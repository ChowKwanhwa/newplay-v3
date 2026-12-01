import {coinBalance} from '../src/coins';
/* Dedicated Stack namespace; does not use or alter Jump/2048 rank tables. */
import Replay from './replay.cjs';

const {VERSION,LIMITS,validateDrops,replayStack}=Replay;
const TTL=30*60*1000, SLACK_US=250000, MAX_GUEST_PROOFS=40;
const COOKIE_PREFIX='__Host-newplay.stack-';
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const SECRET=/^[a-f0-9]{64}$/;
const PROOF=/^[a-f0-9]{32}$/;
const AVATAR=/^plai-avatar-(00[1-9]|0[12][0-9]|030)$/;
const TIERS=JSON.stringify([{height:10,amount:1},{height:20,amount:2},{height:35,amount:3},{height:50,amount:4}]);
const common={'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Vary':'Cookie, Origin'};
function json(value:any,status=200,cookies:string[]=[]){
 const headers=new Headers(common);for(const c of cookies)headers.append('Set-Cookie',c);
 return Response.json(value,{status,headers});
}
const fail=(error:string,status:number)=>json({error},status);
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const sha=async(text:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))));
const own=(value:any,keys:string[])=>Object.keys(value).sort().join(',')===keys.slice().sort().join(',');
const cookieName=(runId:string)=>COOKIE_PREFIX+runId.replaceAll('-','');
const cookiePairs=(req:Request)=>(req.headers.get('Cookie')??'').split(';').map(s=>s.trim());
function readGuest(req:Request,runId:string) {
 const prefix=cookieName(runId)+'=', found=cookiePairs(req).filter(s=>s.startsWith(prefix));
 const value=found.length===1?found[0].slice(prefix.length):'';
 return PROOF.test(value)?value:null;
}
function guestCookie(runId:string,proof:string,seconds:number) {
 return cookieName(runId)+'='+proof+'; Path=/; Max-Age='+seconds+'; Secure; HttpOnly; SameSite=Lax';
}
function sameViewer(scope:any,s:any){return s ? typeof scope==='string'&&SECRET.test(scope)&&scope===s.scope : scope===null;}
const rankSql=(alias:string)=>`1+(SELECT COUNT(*) FROM stack_best lead WHERE lead.score>${alias}.score OR (lead.score=${alias}.score AND lead.resultOrder<${alias}.resultOrder))`;
const sessionLive='EXISTS (SELECT 1 FROM session live WHERE live.id=? AND live.userId=? AND live.expiresAt>?)';

type StackCtx={
 db:any,
 input:(limit:number)=>Promise<any>,
 viewer:()=>Promise<{userId:string,sessionId:string,scope:string}|null>,
 filterRows:(rows:any[])=>Promise<any[]>,
 now?:()=>number
};

export async function handleStack(req:Request,path:string,ctx:StackCtx):Promise<Response> {
 const {db}=ctx,now=ctx.now??Date.now;
 const viewer=await ctx.viewer();
 if(path==='/stack/list'){
  const result=await db.prepare('SELECT p.userId,p.nickname,p.avatarId,b.score FROM stack_best b JOIN public_profile p ON p.userId=b.userId ORDER BY b.score DESC,b.resultOrder ASC LIMIT 100').all();
  const alive=await ctx.filterRows(result.results);
  const rows=alive.map((r:any)=>({nickname:r.nickname,score:r.score,avatarKey:AVATAR.test(r.avatarId)?r.avatarId:'plai-avatar-001'}));
  return json({gameId:'stack',rows,...(viewer?{viewer:{index:alive.findIndex((r:any)=>r.userId===viewer.userId),scope:viewer.scope}}:{})});
 }
 if(path==='/stack/personal'){
  if(!viewer)return fail('unauthorized',401);
  const r=await db.prepare(`SELECT b.score, ${rankSql('b')} AS bestRank FROM stack_best b WHERE b.userId=?`).bind(viewer.userId).first();
  return json({gameId:'stack',bestScore:r?.score??null,bestRank:r?.bestRank??null,viewerScope:viewer.scope});
 }
 if(path==='/stack/start'){
  const data=await ctx.input(512);
  if(!own(data,['viewerScope'])&&!own(data,['viewerScope','abandon']))return fail('invalid_request',400);
  if(!sameViewer(data.viewerScope,viewer))return fail('viewer_changed',409);
  const abandoned=data.abandon;
  if(abandoned!==undefined&&(!abandoned||typeof abandoned!=='object'||Array.isArray(abandoned)||!own(abandoned,['runId','key'])||
    typeof abandoned.runId!=='string'||!UUID.test(abandoned.runId)||typeof abandoned.key!=='string'||!SECRET.test(abandoned.key)))return fail('invalid_request',400);
  let releases:any[]=[];
  const cookies:string[]=[];
  if(abandoned){
   const oldProof=readGuest(req,abandoned.runId);
   if(oldProof){
    const keyHash=await sha(abandoned.key),guestHash=await sha(oldProof);
    const predicate='runId=? AND userId IS NULL AND sessionId IS NULL AND finalizedAt IS NULL AND keyHash=? AND guestHash=?';
    const args=[abandoned.runId,keyHash,guestHash];
    if(await db.prepare('SELECT 1 AS present FROM stack_run WHERE '+predicate).bind(...args).first()){
     releases=[db.prepare('DELETE FROM stack_run WHERE '+predicate).bind(...args)];
     cookies.push(guestCookie(abandoned.runId,'',0));
    }
   }
  }
  const heldProofs=cookiePairs(req).filter(row=>/^__Host-newplay\.stack-[a-f0-9]{32}=/.test(row)).length;
  if(!viewer&&heldProofs-releases.length>=MAX_GUEST_PROOFS)return fail('too_many_guest_runs',429);
  const nowMs=now(),expiresAt=nowMs+TTL,runId=crypto.randomUUID();
  const key=hex(crypto.getRandomValues(new Uint8Array(32))),keyHash=await sha(key);
  const proof=viewer?null:hex(crypto.getRandomValues(new Uint8Array(16)));
  const cleanup=db.prepare('DELETE FROM stack_run WHERE runId IN (SELECT runId FROM stack_run WHERE expiresAt<=? AND finalizedAt IS NULL ORDER BY expiresAt LIMIT 16)').bind(nowMs);
  const create=viewer
   ? db.prepare(`INSERT INTO stack_run(runId,userId,sessionId,guestHash,keyHash,ruleVersion,createdAt,expiresAt)
        SELECT ?,?,?,NULL,?,?,?,? WHERE ${sessionLive}`).bind(runId,viewer.userId,viewer.sessionId,keyHash,VERSION,nowMs,expiresAt,viewer.sessionId,viewer.userId,nowMs)
   : db.prepare('INSERT INTO stack_run(runId,userId,sessionId,guestHash,keyHash,ruleVersion,createdAt,expiresAt) VALUES(?,NULL,NULL,?,?,?,?,?)').bind(runId,await sha(proof!),keyHash,VERSION,nowMs,expiresAt);
  const inserted=await db.batch([cleanup,create,...releases]);
  if(inserted[1].meta.changes!==1)return fail('viewer_changed',409);
  if(proof)cookies.push(guestCookie(runId,proof,TTL/1000));
  return json({gameId:'stack',runId,key,mode:viewer?'member':'guest',viewerScope:viewer?.scope??null,expiresAt,limits:LIMITS,rewardPolicy:'per-run-v1'},200,cookies);
 }
 if(path!=='/stack/submit')return fail('not_found',404);
 if(!viewer)return fail('unauthorized',401);
 const data=await ctx.input(LIMITS.maxBytes);
 if(!own(data,['runId','key','dropsUs','viewerScope'])||typeof data.runId!=='string'||!UUID.test(data.runId)||typeof data.key!=='string'||!SECRET.test(data.key))return fail('invalid_request',400);
 if(!sameViewer(data.viewerScope,viewer))return fail('viewer_changed',409);
 const {runId}=data, {userId,sessionId,scope}=viewer;
 const keyHash=await sha(data.key);
 const run=await db.prepare('SELECT * FROM stack_run WHERE runId=?').bind(runId).first();
 if(!run||run.keyHash!==keyHash)return fail('run_unavailable',404);
 if(run.ruleVersion!==VERSION)return fail('rule_version_unsupported',409);
 let guestHash:string|null=null;
 if(run.userId!==null){
  if(run.userId!==userId||run.sessionId!==sessionId)return fail('run_unavailable',404);
 }else{
  const proof=readGuest(req,runId);
  guestHash=proof?await sha(proof):null;
  if(!guestHash||run.guestHash!==guestHash)return fail('run_unavailable',404);
 }
 try {validateDrops(data.dropsUs);} catch {return fail('invalid_transcript',400);}
 const transcriptHash=await sha(JSON.stringify(data.dropsUs));
 if(run.transcriptHash&&run.transcriptHash!==transcriptHash)return fail('run_already_finalized',409);
 const at=now();
 if(!run.transcriptHash&&run.expiresAt<=at)return fail('run_expired',410);
 if(!run.transcriptHash){
  let replay;
  try {replay=replayStack(data.dropsUs);} catch {return fail('invalid_transcript',400);}
  if(!replay.complete)return fail('run_not_finished',400);
  if(replay.elapsedUs>Math.max(0,at-run.createdAt)*1000+SLACK_US)return fail('invalid_elapsed',400);
  const {score}=replay;
  // One atomic batch. Every downstream write requires this exact user/session/hash, including concurrent retries.
  const write=await db.batch([
   db.prepare(`UPDATE stack_run SET userId=?,sessionId=?,guestHash=NULL,transcriptHash=?,score=?,finalizedAt=?
    WHERE runId=? AND keyHash=? AND ruleVersion=? AND finalizedAt IS NULL AND expiresAt>?
    AND ((userId=? AND sessionId=?) OR (userId IS NULL AND sessionId IS NULL AND guestHash=?))
    AND ${sessionLive}`)
    .bind(userId,sessionId,transcriptHash,score,at,runId,keyHash,VERSION,at,userId,sessionId,guestHash,sessionId,userId,at),
   db.prepare(`INSERT INTO stack_result(runId,userId,score,previousBest,previousRank,improved)
    SELECT r.runId,r.userId,r.score,old.score,CASE WHEN old.score IS NOT NULL THEN ${rankSql('old')} END,
      CASE WHEN r.score>COALESCE(old.score,0) THEN 1 ELSE 0 END
    FROM stack_run r LEFT JOIN stack_best old ON old.userId=r.userId
    WHERE r.runId=? AND r.userId=? AND r.sessionId=? AND r.transcriptHash=? AND ${sessionLive}
    ON CONFLICT(runId) DO NOTHING`).bind(runId,userId,sessionId,transcriptHash,sessionId,userId,at),
   db.prepare(`INSERT INTO stack_best(userId,score,resultOrder)
    SELECT q.userId,q.score,q.resultOrder FROM stack_result q JOIN stack_run r ON r.runId=q.runId
    WHERE r.runId=? AND r.userId=? AND r.sessionId=? AND r.transcriptHash=? AND q.score>0 AND q.progressReady=0
    AND ${sessionLive}
    ON CONFLICT(userId) DO UPDATE SET score=excluded.score,resultOrder=excluded.resultOrder WHERE excluded.score>stack_best.score`)
    .bind(runId,userId,sessionId,transcriptHash,sessionId,userId,at),
   db.prepare(`INSERT INTO game_coin_event(eventId,userId,runId,platformId,kind,amount,createdAt,stackRunId)
    SELECT 'stack-run-milestone:'||r.runId||':'||json_extract(t.value,'$.height'), r.userId, NULL,
      json_extract(t.value,'$.height'), 'stack_milestone', json_extract(t.value,'$.amount'), ?, r.runId
    FROM stack_run r JOIN stack_result q ON q.runId=r.runId CROSS JOIN json_each(?) t
    WHERE r.runId=? AND r.userId=? AND r.sessionId=? AND r.transcriptHash=? AND q.progressReady=0
    AND r.score>=json_extract(t.value,'$.height') AND ${sessionLive}
    ON CONFLICT(stackRunId,platformId) WHERE kind='stack_milestone' AND stackRunId IS NOT NULL DO NOTHING`).bind(at,TIERS,runId,userId,sessionId,transcriptHash,sessionId,userId,at),
   db.prepare(`UPDATE stack_result SET progressReady=1,newRank=
    (SELECT ${rankSql('b')} FROM stack_best b WHERE b.userId=stack_result.userId)
    WHERE runId=? AND userId=? AND progressReady=0 AND EXISTS
    (SELECT 1 FROM stack_run r WHERE r.runId=stack_result.runId AND r.sessionId=? AND r.transcriptHash=?)
    AND ${sessionLive}`).bind(runId,userId,sessionId,transcriptHash,sessionId,userId,at)
  ]);
  return receipt(db,req,runId,userId,sessionId,scope,transcriptHash,now(),write[0].meta.changes!==1);
 }
 return receipt(db,req,runId,userId,sessionId,scope,transcriptHash,now(),true);
}

async function receipt(db:any,req:Request,runId:string,userId:string,sessionId:string,scope:string,transcriptHash:string,at:number,duplicate:boolean) {
 const [result,award]=await db.batch([
  db.prepare(`SELECT r.userId,r.sessionId,r.transcriptHash,r.expiresAt,q.score,q.previousBest,q.previousRank,q.newRank,q.improved,q.progressReady,
    own.score AS bestScore,CASE WHEN own.score IS NOT NULL THEN ${rankSql('own')} END AS bestRank
    FROM stack_run r LEFT JOIN stack_result q ON q.runId=r.runId LEFT JOIN stack_best own ON own.userId=r.userId
    WHERE r.runId=? AND ${sessionLive}`).bind(runId,sessionId,userId,at),
  db.prepare('SELECT platformId AS height,amount FROM game_coin_event WHERE stackRunId=? AND userId=? AND kind=\'stack_milestone\' ORDER BY platformId').bind(runId,userId)
 ]);
 const r=result.results[0];
 if(!r||r.userId!==userId||r.sessionId!==sessionId)return fail(!r?'viewer_changed':'run_unavailable',!r?409:404);
 if(r.transcriptHash!==transcriptHash)return fail('run_already_finalized',409);
 if(!r.progressReady)return fail('settlement_unconfirmed',503);
 const tiers=award.results;
 return json({accepted:true,gameId:'stack',score:r.score,bestScore:r.bestScore??null,bestRank:r.bestRank??null,
   improved:!!r.improved,replayed:true,viewerScope:scope,progress:{previousBest:r.previousBest,previousRank:r.previousRank,newRank:r.newRank},
   coins:{balance:await coinBalance(db,userId),credited:tiers.reduce((s:number,x:any)=>s+x.amount,0),tiers},duplicate},
   200,readGuest(req,runId)?[guestCookie(runId,'',0)]:[]);
}
