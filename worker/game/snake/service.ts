/* Lightweight test-era Snake ranks. A timed nonce binds a result to a live
   member session; client scores are not proof of gameplay. Never awards coins. */
const TTL=2*60*60*1000;
const MAX_SCORE=2_000_000;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const TOKEN=/^[a-f0-9]{64}$/;
const AVATAR=/^plai-avatar-(00[1-9]|0[12][0-9]|030)$/;
const headers={'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Vary':'Cookie, Origin'};
const json=(body:unknown,status=200)=>Response.json(body,{status,headers});
const fail=(error:string,status:number)=>json({error},status);
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const hash=async(value:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
const exact=(data:any,...fields:string[])=>Object.keys(data).length===fields.length&&fields.every(k=>Object.hasOwn(data,k));
const live='EXISTS (SELECT 1 FROM session WHERE id=? AND userId=? AND expiresAt>?)';
const join='FROM snake_best b JOIN public_profile p ON p.userId=b.userId JOIN user u ON u.id=b.userId';
const order='ORDER BY b.score DESC,b.resultOrder ASC';
type RowFilter=(rows:any[])=>Promise<any[]>;
type Context={db:any,input:(limit:number)=>Promise<any>,viewer:()=>Promise<{userId:string,sessionId:string,scope:string}|null>,filterRows:RowFilter,now?:()=>number};

export async function snakeSummary(db:any,userId:string,filterRows:RowFilter){
 const own=await db.prepare(`SELECT b.score,b.resultOrder ${join} WHERE b.userId=?`).bind(userId).first();
 if(!own)return {gameId:'snake',bestScore:null,rank:null,rankStatus:'no_score'};
 try{
  const ahead=async()=>(await db.prepare(`SELECT b.userId ${join} WHERE b.score>? OR (b.score=? AND b.resultOrder<?) ${order} LIMIT 513`).bind(own.score,own.score,own.resultOrder).all()).results;
  const rows=await ahead();
  if(rows.length>512)throw Error('rank_budget');
  const active=await filterRows(rows);
  const [latest,check]=await Promise.all([db.prepare('SELECT score,resultOrder FROM snake_best WHERE userId=?').bind(userId).first(),ahead()]);
  if(latest?.score!==own.score||latest?.resultOrder!==own.resultOrder||check.length!==rows.length||check.some((r:any,i:number)=>r.userId!==rows[i].userId))throw Error('rank_changed');
  return {gameId:'snake',bestScore:own.score,rank:active.length+1,rankStatus:'ok'};
 }catch{return {gameId:'snake',bestScore:own.score,rank:null,rankStatus:'unavailable'};}
}

export async function handleSnake(path:string,ctx:Context){
 const {db,filterRows}=ctx,now=ctx.now??Date.now;
 const viewer=await ctx.viewer();
 if(path==='/snake/list'){
  const result=await db.prepare(`SELECT b.userId,b.score,p.nickname,p.avatarId ${join} ${order} LIMIT 100`).all();
  const active=await filterRows(result.results);
  return json({gameId:'snake',rows:active.map(r=>({nickname:r.nickname,score:r.score,avatarKey:AVATAR.test(r.avatarId)?r.avatarId:'plai-avatar-001'})),
   ...(viewer?{viewer:{index:active.findIndex(r=>r.userId===viewer.userId),scope:viewer.scope}}:{})});
 }
 if(!viewer)return fail('unauthorized',401);
 const {userId,sessionId,scope}=viewer;
 const data=await ctx.input(512);
 if(path==='/snake/start'){
  if(!exact(data,'viewerScope'))return fail('invalid_request',400);
  if(data.viewerScope!==scope)return fail('viewer_changed',409);
  const at=now(),runId=crypto.randomUUID(),key=hex(crypto.getRandomValues(new Uint8Array(32)));
  const hasAuthority=await db.prepare("SELECT 1 AS present FROM sqlite_schema WHERE type='table' AND name='snake_authority_run'").first();
  const cleanSQL="DELETE FROM snake_run WHERE runId IN (SELECT runId FROM snake_run WHERE expiresAt<=?"+(hasAuthority?" AND NOT EXISTS(SELECT 1 FROM snake_authority_run a WHERE a.runId=snake_run.runId AND a.status='active')":'')+" ORDER BY expiresAt LIMIT 16)";
  const writes=await db.batch([
   db.prepare(cleanSQL).bind(at),
   db.prepare(`INSERT INTO snake_run(runId,userId,sessionId,keyHash,createdAt,expiresAt)
    SELECT ?,?,?,?,?,? WHERE ${live}`).bind(runId,userId,sessionId,await hash(key),at,at+TTL,sessionId,userId,at)
  ]);
  if(writes[1].meta.changes!==1)return fail('viewer_changed',409);
  return json({runId,key,viewerScope:scope});
 }
 const {runId,key,score}=data;
 if(!exact(data,'runId','key','score','viewerScope')||typeof runId!=='string'||!UUID.test(runId)||typeof key!=='string'||!TOKEN.test(key)||!Number.isSafeInteger(score)||score<0||score>MAX_SCORE)return fail('invalid_request',400);
 if(data.viewerScope!==scope)return fail('viewer_changed',409);
 const keyHash=await hash(key),at=now(),ownership='runId=? AND userId=? AND sessionId=? AND keyHash=?',args=[runId,userId,sessionId,keyHash];
 const run=await db.prepare('SELECT createdAt,expiresAt,score FROM snake_run WHERE '+ownership).bind(...args).first();
 if(!run)return fail('run_unavailable',404);
 const authoritySchema=await db.prepare("SELECT 1 AS present FROM sqlite_schema WHERE type='table' AND name='snake_authority_run'").first();
 if(authoritySchema){const authoritative=await db.prepare('SELECT stateJSON,engineVersion FROM snake_authority_run WHERE runId=? AND userId=? AND sessionId=? AND keyHash=?').bind(...args).first();if(authoritative){if(['snake-authority-v5-deferred1','snake-authority-v6-combat2','snake-authority-v7-hold1'].includes(authoritative.engineVersion)&&!await db.prepare('SELECT 1 AS present FROM snake_result WHERE runId=? AND userId=?').bind(runId,userId).first())return fail('authority_score_required',409);const state=JSON.parse(authoritative.stateJSON);if(!state.ended||state.score!==score)return fail('authority_score_required',409);}}
 if(run.score!==null&&run.score!==score)return fail('run_already_finalized',409);
 if(run.score===null){
  if(run.expiresAt<=at)return fail('run_expired',410);
  // Generous allowance covers early pickup clusters, dashes, and chain interceptions.
  // This is intentionally a coarse bound, not replay or anti-cheat verification.
  if(score>2000+1500*Math.max(0,(at-run.createdAt)/1000))return fail('invalid_score',400);
  await db.batch([
   db.prepare(`UPDATE snake_run SET score=?,finalizedAt=? WHERE ${ownership}
    AND score IS NULL AND expiresAt>? AND ${live}`).bind(score,at,...args,at,sessionId,userId,at),
   db.prepare(`INSERT INTO snake_result(runId,userId,score,improved)
    SELECT r.runId,r.userId,r.score,CASE WHEN r.score>COALESCE(b.score,0) THEN 1 ELSE 0 END
    FROM snake_run r LEFT JOIN snake_best b ON b.userId=r.userId
    WHERE r.runId=? AND r.userId=? AND r.sessionId=? AND r.keyHash=? AND r.score=? AND ${live}
    ON CONFLICT(runId) DO NOTHING`).bind(...args,score,sessionId,userId,at),
   db.prepare(`INSERT INTO snake_best(userId,score,resultOrder)
    SELECT q.userId,q.score,q.resultOrder FROM snake_result q WHERE q.runId=? AND q.userId=? AND q.score=? AND q.improved=1 AND ${live}
    ON CONFLICT(userId) DO UPDATE SET score=excluded.score,resultOrder=excluded.resultOrder WHERE excluded.score>snake_best.score`).bind(runId,userId,score,sessionId,userId,at)
  ]);
 }
 const receipt=await db.prepare(`SELECT r.score,q.improved FROM snake_run r LEFT JOIN snake_result q ON q.runId=r.runId
  WHERE r.runId=? AND r.userId=? AND r.sessionId=? AND r.keyHash=? AND ${live}`).bind(...args,sessionId,userId,now()).first();
 if(!receipt)return fail('viewer_changed',409);
 if(receipt.score!==null&&receipt.score!==score)return fail('run_already_finalized',409);
 if(receipt.improved===null)return fail('settlement_unconfirmed',503);
 const personal=await snakeSummary(db,userId,filterRows);
 return json({accepted:true,gameId:'snake',bestScore:personal.bestScore,bestRank:personal.rank,viewerScope:scope,improved:!!receipt.improved});
}
