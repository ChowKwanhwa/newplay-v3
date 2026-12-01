import {guestActions} from './guest-codec';
import {beforeBest,afterBest,progressFor,progressSchemaSQL} from './progress';
import {GUEST_HASH_PREFIX,cleanExpiredGuestRuns} from './guest-lifecycle.mjs';
import {replayRank} from './rank';
import {POLICY_2048,gameOver2048,milestoneEvents,milestoneWrite,milestoneReceipt} from './rewards-2048';
import Engine from './engine.cjs';
import JumpReplay from './jump-review/replay.cjs';
/** Isolated 2048 replay MVP. No bot resistance or production trust claim. */
export const rankSchemaSQL=`CREATE TABLE IF NOT EXISTS rank_run(runId TEXT PRIMARY KEY,gameId TEXT NOT NULL DEFAULT '2048' CHECK(gameId IN ('2048','jump')),userId TEXT REFERENCES user(id) ON DELETE CASCADE,seed INTEGER NOT NULL,flags TEXT NOT NULL DEFAULT '{}',keyHash TEXT NOT NULL,createdAt INTEGER NOT NULL,expiresAt INTEGER NOT NULL,transcriptHash TEXT,score INTEGER,finalizedAt INTEGER);
CREATE TABLE IF NOT EXISTS rank_result(resultOrder INTEGER PRIMARY KEY AUTOINCREMENT,gameId TEXT NOT NULL DEFAULT '2048' CHECK(gameId IN ('2048','jump')),runId TEXT NOT NULL UNIQUE REFERENCES rank_run(runId) ON DELETE CASCADE,userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,score INTEGER NOT NULL CHECK(score>=0),transcriptHash TEXT NOT NULL,bestCombo INTEGER CHECK(bestCombo IS NULL OR (gameId='jump' AND typeof(bestCombo)='integer' AND bestCombo BETWEEN 0 AND 100000)));
CREATE TABLE IF NOT EXISTS rank_best(userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,gameId TEXT NOT NULL DEFAULT '2048' CHECK(gameId IN ('2048','jump')),score INTEGER NOT NULL CHECK(score>=0),resultOrder INTEGER NOT NULL REFERENCES rank_result(resultOrder) ON DELETE CASCADE,PRIMARY KEY(userId,gameId));
CREATE INDEX IF NOT EXISTS rank_best_order ON rank_best(gameId,score DESC,resultOrder ASC);
CREATE INDEX IF NOT EXISTS rank_jump_best_combo ON rank_result(userId,bestCombo DESC) WHERE gameId='jump' AND bestCombo IS NOT NULL;`+progressSchemaSQL;
export async function initRank(db:any){await db.exec(rankSchemaSQL.replaceAll('\n',' '));}
const MAX_BYTES=200000,MAX_MOVES=20000,TTL=86400000,GUEST_TTL=1800000,GUEST_2048_TTL=86400000;
const json=(x:any,status=200,extra:any={})=>Response.json(x,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
async function digest(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');}
async function body(req:Request){if(req.headers.get('content-type')?.split(';')[0]!=='application/json')throw Error('body');const reader=req.body?.getReader();if(!reader)throw Error('body');let bytes=0,chunks:Uint8Array[]=[];while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>MAX_BYTES){await reader.cancel();throw Error('body')}chunks.push(value)}const data=new Uint8Array(bytes);let offset=0;for(const c of chunks){data.set(c,offset);offset+=c.length}const parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('body');return parsed;}
const guestCookie=(gameId:string)=>gameId==='2048'?'__Host-newplay.game-2048-guest.v1':'__Host-newplay.game-guest.v1';
function guestBrowser(req:Request,gameId:string){const name=guestCookie(gameId);const pairs=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(name+'='));const value=pairs.length===1?pairs[0].slice(name.length+1):'';return /^[a-f0-9]{64}$/.test(value)?value:null;}
const randomKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
export async function handleRank(req:Request,db:any,auth:any):Promise<Response|null>{
 const url=new URL(req.url),path=url.pathname;if(!['/api/rank/guest/start','/api/rank/guest/claim'].includes(path))return null;if(!['/api/rank/start','/api/rank/submit','/api/rank/list','/api/rank/guest/start','/api/rank/guest/claim'].includes(path))return null;
 if(path==='/api/rank/list'){
  if(req.method!=='GET')return json({error:'method_not_allowed'},405);
  const gameId=url.searchParams.get('gameId')||'2048';if(!['2048','jump'].includes(gameId))return json({error:'invalid_game'},400);
  let rows=(await db.prepare('SELECT p.userId,p.nickname,p.avatarId,b.score FROM rank_best b JOIN public_profile p ON p.userId=b.userId WHERE b.gameId=? ORDER BY b.score DESC,b.resultOrder ASC LIMIT 100').bind(gameId).all()).results;
  if(auth.filterRankRows)rows=await auth.filterRankRows(rows);const viewer=await auth.viewer?.();return json({... (viewer?{viewer:{index:rows.findIndex((r:any)=>r.userId===viewer.userId),scope:viewer.scope}}:{}),rows:rows.map((r:any)=>({nickname:r.nickname,score:r.score,...({avatarKey:/^plai-avatar-(00[1-9]|0[12][0-9]|030)$/.test(r.avatarId)?r.avatarId:'plai-avatar-001'})}))});
 }
 if(req.method!=='POST')return json({error:'method_not_allowed'},405);
 if(req.headers.get('origin')!==(auth.allowedOrigin||url.origin)||req.headers.get('sec-fetch-site')==='cross-site')return json({error:'forbidden'},403);
 let data;try{data=await body(req)}catch{return json({error:'invalid_request'},400)}
 const guestStart=path==='/api/rank/guest/start',guestClaim=path==='/api/rank/guest/claim';if(path==='/api/rank/start'||guestStart){
  if(Object.keys(data).some(k=>!['gameId','flags'].includes(k))||(data.gameId!==undefined&&!['2048','jump'].includes(data.gameId)))return json({error:'invalid_request'},400);
  const owner=await auth.api.getSession({headers:req.headers});if(guestStart&&owner?.user?.id)return json({error:'already_authenticated'},409);if(!guestStart&&!owner?.user?.id)return json({error:'unauthorized'},401);const gameId=data.gameId;if(!['jump','2048'].includes(gameId))return json({error:'invalid_game'},400);if(gameId==='2048'?auth.rewards2048!==true:auth.guestJump===false)return json({error:'not_available'},404);
  const flags=data.flags??{};if(!flags||typeof flags!=='object'||Array.isArray(flags)||Object.keys(flags).some(k=>!['reduced','readableFinal'].includes(k))||Object.values(flags).some(v=>typeof v!=='boolean')||(flags.reduced&&flags.readableFinal)||(gameId==='2048'&&Object.keys(flags).length))return json({error:'invalid_request'},400);
  const pays=gameId==='2048';const storedFlags=pays?{rewardPolicy:POLICY_2048}:{reduced:!!flags.reduced,readableFinal:!!flags.readableFinal};
  if(guestStart){try{await cleanExpiredGuestRuns(db);}catch{return json({error:'temporarily_unavailable'},503);}}const runId=crypto.randomUUID(),key=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join(''),seed=crypto.getRandomValues(new Uint32Array(1))[0],createdAt=Date.now(),guestTTL=pays?GUEST_2048_TTL:GUEST_TTL,expiresAt=createdAt+(guestStart?guestTTL:TTL),browser=guestStart?(guestBrowser(req,gameId)||randomKey()):null;
  await db.prepare('INSERT INTO rank_run(runId,userId,seed,keyHash,createdAt,expiresAt,gameId,flags) VALUES (?,?,?,?,?,?,?,?)').bind(runId,guestStart?null:owner.user.id,seed,guestStart?GUEST_HASH_PREFIX+await digest('guest-v1:'+gameId+':'+browser+':'+key):await digest(key),createdAt,expiresAt,gameId,JSON.stringify(storedFlags)).run();return json({runId,seed,key,expiresAt,gameId,guest:guestStart,flags:pays?{}:storedFlags,...(pays?{rewardPolicy:POLICY_2048}:{}),limits:{maxBytes:MAX_BYTES,maxMoves:MAX_MOVES,...(pays?{}:{traceCodecs:['gzip-json-v1'],...JumpReplay.LIMITS})}},200,guestStart?{'Set-Cookie':`${guestCookie(gameId)}=${browser}; Path=/; Max-Age=${guestTTL/1000}; Secure; HttpOnly; SameSite=Lax`}:{});
 }
 const session=await auth.api.getSession({headers:req.headers});if(!session?.user?.id)return json({error:'unauthorized'},401);const userId=session.user.id;if(guestClaim&&(typeof data.claimProof!=='string'||data.claimProof!==session.claimProof))return json({error:'session_changed'},401);
 if(typeof data.runId!=='string'||data.runId.length>64||typeof data.key!=='string'||!/^[a-f0-9]{64}$/.test(data.key))return json({error:'invalid_request'},400);
 const run=await db.prepare('SELECT * FROM rank_run WHERE runId=?').bind(data.runId).first();const browser=guestClaim?guestBrowser(req,run?.gameId):null;const expectedHash=guestClaim?GUEST_HASH_PREFIX+await digest('guest-v1:'+run?.gameId+':'+browser+':'+data.key):await digest(data.key);if(!run||(guestClaim?(!browser||(run.userId!==null&&run.userId!==userId)):run.userId!==userId)||run.keyHash!==expectedHash)return json({error:'run_unavailable'},404);
 const pays=run.gameId==='2048'&&JSON.parse(run.flags).rewardPolicy===POLICY_2048;
 if(run.gameId==='2048'?(!pays||auth.rewards2048!==true):run.gameId!=='jump'||auth.guestJump===false)return json({error:'not_available'},404);
 if(run.transcriptHash&&JSON.parse(run.flags).claimScope!==session.claimProof)return json({error:'session_changed'},409);const field=run.gameId==='2048'?'directions':'actions';if(Object.hasOwn(data,'trace')){if(pays||Object.keys(data).sort().join(',')!=='claimProof,key,runId,trace')return json({error:'invalid_request'},400);try{data.actions=await guestActions(data.trace);delete data.trace;}catch{return json({error:'invalid_trace'},400);}}
 if(Object.keys(data).sort().join(',')!==[field,'key','runId',...(guestClaim?['claimProof']:[])].sort().join(',')||!Array.isArray(data[field]))return json({error:'invalid_request'},400);
 if(run.gameId==='2048'&&(data.directions.length>MAX_MOVES||!data.directions.every((d:any)=>Engine.DIRECTIONS.includes(d))))return json({error:'invalid_request'},400);
 const transcriptHash=await digest(JSON.stringify(data[field]));
 if(run.transcriptHash&&run.transcriptHash!==transcriptHash)return json({error:'run_already_finalized'},409);
 if(!run.transcriptHash&&run.expiresAt<=Date.now())return json({error:'run_expired'},410);
 let score,bestCombo:number|null=null,events:any[]=[];try{if(pays){const replay=replayRank(run.seed,data.directions,true);if(!gameOver2048(replay.board))return json({error:'run_not_finished'},400);score=replay.score;events=milestoneEvents(replay.board);}else{const replay=JumpReplay.replayJump(run.seed,data.actions,(({claimScope,...flags})=>flags)(JSON.parse(run.flags)));if(!replay.complete)return json({error:'run_not_finished'},400);score=replay.score;bestCombo=replay.bestCombo;}if(!Number.isSafeInteger(score)||score<0)throw Error('score');}catch{return json({error:'invalid_transcript'},400)}
 const now=Date.now(),award=pays?milestoneWrite(db,data.runId,userId,transcriptHash,events,now,session.claimProof):null;
 const committed=await db.batch([
  db.prepare("SELECT json(CASE WHEN EXISTS(SELECT 1 FROM session WHERE id=? AND userId=? AND expiresAt>(julianday('now')-2440587.5)*86400000) THEN 'true' ELSE 'guest_session_revoked' END) AS live").bind(session.sessionId,userId),
  db.prepare(`UPDATE rank_run SET transcriptHash=?,score=?,finalizedAt=?,userId=?,flags=json_set(flags,'$.claimScope',?) WHERE runId=? AND (userId IS NULL OR userId=?) AND transcriptHash IS NULL AND expiresAt>?`).bind(transcriptHash,score,now,userId,session.claimProof,data.runId,userId,now),
  db.prepare('INSERT INTO rank_result(runId,userId,score,transcriptHash,gameId,bestCombo) SELECT runId,userId,score,transcriptHash,gameId,? FROM rank_run WHERE runId=? AND userId=? AND transcriptHash=? ON CONFLICT(runId) DO NOTHING').bind(bestCombo,data.runId,userId,transcriptHash),
  beforeBest(db,data.runId,userId,now),
  db.prepare('INSERT INTO rank_best(userId,score,resultOrder,gameId) SELECT userId,score,resultOrder,gameId FROM rank_result WHERE runId=? AND userId=? AND transcriptHash=? ON CONFLICT(userId,gameId) DO UPDATE SET score=excluded.score,resultOrder=excluded.resultOrder WHERE excluded.score>rank_best.score').bind(data.runId,userId,transcriptHash),
  afterBest(db,data.runId,userId,now),...(award?[award]:[])
 ]).catch(async error=>{const live=await db.prepare("SELECT 1 AS live FROM session WHERE id=? AND userId=? AND expiresAt>(julianday('now')-2440587.5)*86400000").bind(session.sessionId,userId).first();if(!live)return null;throw error;});
 if(!committed)return json({error:'session_changed'},401);
 const final=await db.prepare('SELECT score,transcriptHash FROM rank_result WHERE runId=? AND userId=?').bind(data.runId,userId).first();if(!final)return json({error:'run_expired'},410);if(final.transcriptHash!==transcriptHash||final.score!==score)return json({error:'run_already_finalized'},409);
 const claimedRun=await db.prepare('SELECT flags FROM rank_run WHERE runId=?').bind(data.runId).first();if(JSON.parse(claimedRun.flags).claimScope!==session.claimProof)return json({error:'session_changed'},409);
 const best=await db.prepare('SELECT score FROM rank_best WHERE userId=? AND gameId=?').bind(userId,run.gameId).first();return json({accepted:true,score:final.score,bestScore:best.score,improved:committed[4].meta.changes>0,replayed:true,...(pays?{coins:await milestoneReceipt(db,data.runId,userId,award?committed[6]:null)}:{}),progress:await progressFor(db,data.runId,userId),viewerScope:(await auth.viewer?.())?.scope});
}
