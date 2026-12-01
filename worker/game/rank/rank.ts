import {coinBalance,pickupCoins} from '../src/coins';
import {beforeBest,afterBest,progressFor,progressSchemaSQL} from './progress';
import {POLICY_2048,gameOver2048,milestoneEvents,milestoneWrite,milestoneReceipt,sessionFence,stillLive} from './rewards-2048';
import Engine from './engine.cjs';
import JumpReplay from './jump-review/replay.cjs';
import {guestActions} from './guest-codec';
/** Isolated 2048 replay MVP. No bot resistance or production trust claim. */
export const rankSchemaSQL=`CREATE TABLE IF NOT EXISTS rank_run(runId TEXT PRIMARY KEY,gameId TEXT NOT NULL DEFAULT '2048' CHECK(gameId IN ('2048','jump')),userId TEXT REFERENCES user(id) ON DELETE CASCADE,seed INTEGER NOT NULL,flags TEXT NOT NULL DEFAULT '{}',keyHash TEXT NOT NULL,createdAt INTEGER NOT NULL,expiresAt INTEGER NOT NULL,transcriptHash TEXT,score INTEGER,finalizedAt INTEGER);
CREATE TABLE IF NOT EXISTS rank_result(resultOrder INTEGER PRIMARY KEY AUTOINCREMENT,gameId TEXT NOT NULL DEFAULT '2048' CHECK(gameId IN ('2048','jump')),runId TEXT NOT NULL UNIQUE REFERENCES rank_run(runId) ON DELETE CASCADE,userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,score INTEGER NOT NULL CHECK(score>=0),transcriptHash TEXT NOT NULL,bestCombo INTEGER CHECK(bestCombo IS NULL OR (gameId='jump' AND typeof(bestCombo)='integer' AND bestCombo BETWEEN 0 AND 100000)));
CREATE TABLE IF NOT EXISTS rank_best(userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,gameId TEXT NOT NULL DEFAULT '2048' CHECK(gameId IN ('2048','jump')),score INTEGER NOT NULL CHECK(score>=0),resultOrder INTEGER NOT NULL REFERENCES rank_result(resultOrder) ON DELETE CASCADE,PRIMARY KEY(userId,gameId));
CREATE INDEX IF NOT EXISTS rank_best_order ON rank_best(gameId,score DESC,resultOrder ASC);
CREATE INDEX IF NOT EXISTS rank_jump_best_combo ON rank_result(userId,bestCombo DESC) WHERE gameId='jump' AND bestCombo IS NOT NULL;`+progressSchemaSQL;
export async function initRank(db:any){await db.exec(rankSchemaSQL.replaceAll('\n',' '));}
// Mulberry32, unsigned 32-bit seed. Exactly two draws per tile spawn as V46 engine.
// Deterministic cross-client replay, NOT cryptography, anti-bot, or proof of human play.
export function rankRng(seed:number){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
export function replayRank(seed:number,directions:string[],strict=false){const rng=rankRng(seed);let state=Engine.newGame(rng);for(const direction of directions){if(Engine.gameOver(state.board))throw Error('moves_after_gameover');const move=Engine.turn(state,direction,rng);if(strict&&!move.moved)throw Error('no_effect');state=move.state;}return state;}
const MAX_BYTES=200000,MAX_MOVES=20000,TTL=86400000, JUMP_TRACE_CODEC='gzip-json-v1';
const json=(x:any,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function digest(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');}
async function body(req:Request){if(req.headers.get('content-type')?.split(';')[0]!=='application/json')throw Error('body');const reader=req.body?.getReader();if(!reader)throw Error('body');let bytes=0,chunks:Uint8Array[]=[];while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>MAX_BYTES){await reader.cancel();throw Error('body')}chunks.push(value)}const data=new Uint8Array(bytes);let offset=0;for(const c of chunks){data.set(c,offset);offset+=c.length}const parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('body');return parsed;}
export async function handleRank(req:Request,db:any,auth:any):Promise<Response|null>{
 const url=new URL(req.url),path=url.pathname;if(!['/api/rank/start','/api/rank/submit','/api/rank/list','/api/rank/personal'].includes(path))return null;
 if(path==='/api/rank/personal'){
  const privateJson=(value:any,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie, Origin','X-Content-Type-Options':'nosniff'}});
  if(req.method!=='GET')return privateJson({error:'method_not_allowed'},405);
  const gameId=url.searchParams.get('gameId');if(!['2048','jump'].includes(gameId||'')||url.searchParams.getAll('gameId').length!==1||[...url.searchParams.keys()].some(k=>k!=='gameId'))return privateJson({error:'invalid_query'},400);
  const viewer=await auth.viewer?.();if(!viewer)return privateJson({error:'unauthorized'},401);
  const best=await db.prepare('SELECT score FROM rank_best WHERE userId=? AND gameId=?').bind(viewer.userId,gameId).first();
  return privateJson({gameId,bestScore:best?.score??null,viewerScope:viewer.scope});
 }
 if(path==='/api/rank/list'){
  if(req.method!=='GET')return json({error:'method_not_allowed'},405);
  const gameId=url.searchParams.get('gameId')||'2048';if(!['2048','jump'].includes(gameId))return json({error:'invalid_game'},400);
  // Points keep the existing ordering; the separate verified Jump record
  // performs one top-value lookup per displayed player using the partial index.
  const combo=gameId==='jump';
  const extra=combo?",COALESCE((SELECT bestCombo FROM rank_result WHERE userId=b.userId AND gameId='jump' AND bestCombo IS NOT NULL ORDER BY bestCombo DESC LIMIT 1),0) AS bestCombo":"";
  let rows=(await db.prepare('SELECT p.userId,p.nickname,p.avatarId,b.score'+extra+' FROM rank_best b JOIN public_profile p ON p.userId=b.userId WHERE b.gameId=? ORDER BY b.score DESC,b.resultOrder ASC LIMIT 100').bind(gameId).all()).results;
  if(auth.filterRankRows)rows=await auth.filterRankRows(rows);const viewer=await auth.viewer?.();return json({... (viewer?{viewer:{index:rows.findIndex((r:any)=>r.userId===viewer.userId),scope:viewer.scope}}:{}),rows:rows.map((r:any)=>({nickname:r.nickname,score:r.score,...(combo?{bestCombo:r.bestCombo}:{}),...({avatarKey:/^plai-avatar-(00[1-9]|0[12][0-9]|030)$/.test(r.avatarId)?r.avatarId:'plai-avatar-001'})}))});
 }
 if(req.method!=='POST')return json({error:'method_not_allowed'},405);
 if(req.headers.get('origin')!==(auth.allowedOrigin||url.origin)||req.headers.get('sec-fetch-site')==='cross-site')return json({error:'forbidden'},403);
 let data;try{data=await body(req)}catch{return json({error:'invalid_request'},400)}
 if(path==='/api/rank/start'){
  if(Object.keys(data).some(k=>!['gameId','flags','rewardPolicy'].includes(k))||(data.gameId!==undefined&&!['2048','jump'].includes(data.gameId))
   ||(data.rewardPolicy!==undefined&&(data.gameId!=='2048'||data.rewardPolicy!==POLICY_2048)))return json({error:'invalid_request'},400);
  const owner=await auth.api.getSession({headers:req.headers});if(!owner?.user?.id)return json({error:'unauthorized'},401);const gameId=data.gameId||'2048';
  const flags=data.flags??{};if(!flags||typeof flags!=='object'||Array.isArray(flags)||Object.keys(flags).some(k=>!['reduced','readableFinal'].includes(k))||Object.values(flags).some(v=>typeof v!=='boolean')||(flags.reduced&&flags.readableFinal)||(gameId==='2048'&&Object.keys(flags).length))return json({error:'invalid_request'},400);
  const pays=data.rewardPolicy===POLICY_2048;
  if(pays&&auth.rewards2048!==true)return json({error:'not_available'},404);
  const storedFlags=pays?{rewardPolicy:POLICY_2048}:{reduced:!!flags.reduced,readableFinal:!!flags.readableFinal};
  const runId=crypto.randomUUID(),key=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join(''),seed=crypto.getRandomValues(new Uint32Array(1))[0],createdAt=Date.now(),expiresAt=createdAt+TTL;
  await db.batch([db.prepare('INSERT INTO rank_run(runId,userId,seed,keyHash,createdAt,expiresAt,gameId,flags) VALUES (?,?,?,?,?,?,?,?)').bind(runId,owner.user.id,seed,await digest(key),createdAt,expiresAt,gameId,JSON.stringify(storedFlags)),...(gameId==='jump'?[db.prepare('INSERT INTO game_coin_run(runId,userId,version) VALUES(?,?,1)').bind(runId,owner.user.id)]:[])]);return json({runId,seed,key,expiresAt,gameId,flags:pays?{}:storedFlags,...(pays?{rewardPolicy:POLICY_2048}:{}),limits:{maxBytes:MAX_BYTES,maxMoves:MAX_MOVES,...(gameId==='jump'?{...JumpReplay.LIMITS,traceCodecs:[JUMP_TRACE_CODEC]}:{})}});
 }
 const session=await auth.api.getSession({headers:req.headers});if(!session?.user?.id)return json({error:'unauthorized'},401);const userId=session.user.id;
 if(typeof data.runId!=='string'||data.runId.length>64||typeof data.key!=='string'||!/^[a-f0-9]{64}$/.test(data.key))return json({error:'invalid_request'},400);
 const run=await db.prepare('SELECT * FROM rank_run WHERE runId=?').bind(data.runId).first();if(!run||run.userId!==userId||run.keyHash!==await digest(data.key))return json({error:'run_unavailable'},404);
 if(!['2048','jump'].includes(run.gameId))return json({error:'not_available'},503);
 const field=run.gameId==='2048'?'directions':'actions';
 const keys=Object.keys(data).sort().join(',');
 let replayData:any[];
 if(run.gameId==='jump'&&keys==='key,runId,trace'){
  // Reuse the existing bounded lossless decoder only after proving session, run ownership and key.
  // Hash decoded actions below so byte-for-byte equivalent old/new transport shares one receipt.
  try{replayData=await guestActions(data.trace);}catch{return json({error:'invalid_transcript'},400);}
 }else{
  if(keys!==[field,'key','runId'].sort().join(',')||!Array.isArray(data[field]))return json({error:'invalid_request'},400);
  replayData=data[field];
 }
 if(run.gameId==='2048'&&(replayData.length>MAX_MOVES||!replayData.every((d:any)=>Engine.DIRECTIONS.includes(d))))return json({error:'invalid_request'},400);
 const transcriptHash=await digest(JSON.stringify(replayData));
 if(run.transcriptHash&&run.transcriptHash!==transcriptHash)return json({error:'run_already_finalized'},409);
 if(!run.transcriptHash&&run.expiresAt<=Date.now())return json({error:'run_expired'},410);
 const pays=run.gameId==='2048'&&JSON.parse(run.flags).rewardPolicy===POLICY_2048;
 if(pays&&auth.rewards2048!==true)return json({error:'temporarily_unavailable'},503);
 let score,bestCombo:number|null=null,pickups:any[]=[],events:any[]=[];try{if(run.gameId==='2048'){
  const replay=replayRank(run.seed,data.directions,pays);
  if(pays&&!gameOver2048(replay.board))return json({error:'run_not_finished'},400);
  score=replay.score;if(pays)events=milestoneEvents(replay.board);
 }else{const replay=JumpReplay.replayJump(run.seed,replayData,JSON.parse(run.flags));if(!replay.complete)return json({error:'run_not_finished'},400);score=replay.score;bestCombo=replay.bestCombo;pickups=[...replay.pickups];}if(!Number.isSafeInteger(score)||score<0)throw Error('score');}catch{return json({error:'invalid_transcript'},400)}
 const now=Date.now(),award=pays?milestoneWrite(db,data.runId,userId,transcriptHash,events,now):null;
 const coinWrites=run.gameId==='jump'?pickupCoins(db,data.runId,userId,transcriptHash,pickups,now):award?[award]:[];
 const committed=await db.batch([
  ...(pays?[sessionFence(db,session.sessionId,userId)]:[]),
  db.prepare('UPDATE rank_run SET transcriptHash=?,score=?,finalizedAt=?,userId=? WHERE runId=? AND (userId IS NULL OR userId=?) AND transcriptHash IS NULL AND expiresAt>?').bind(transcriptHash,score,now,userId,data.runId,userId,now),
  db.prepare('INSERT INTO rank_result(runId,userId,score,transcriptHash,gameId,bestCombo) SELECT runId,userId,score,transcriptHash,gameId,? FROM rank_run WHERE runId=? AND userId=? AND transcriptHash=? ON CONFLICT(runId) DO NOTHING').bind(bestCombo,data.runId,userId,transcriptHash),
  beforeBest(db,data.runId,userId,now),
  db.prepare('INSERT INTO rank_best(userId,score,resultOrder,gameId) SELECT userId,score,resultOrder,gameId FROM rank_result WHERE runId=? AND userId=? AND transcriptHash=? ON CONFLICT(userId,gameId) DO UPDATE SET score=excluded.score,resultOrder=excluded.resultOrder WHERE excluded.score>rank_best.score').bind(data.runId,userId,transcriptHash),
  afterBest(db,data.runId,userId,now),...coinWrites
 ]).catch(async error=>{if(pays&&!await stillLive(db,session.sessionId,userId))return null;throw error;});
 if(!committed)return json({error:'session_changed'},401);
 const final=await db.prepare('SELECT score,transcriptHash FROM rank_result WHERE runId=? AND userId=?').bind(data.runId,userId).first();if(!final)return json({error:'run_expired'},410);if(final.transcriptHash!==transcriptHash||final.score!==score)return json({error:'run_already_finalized'},409);
 const best=await db.prepare('SELECT score FROM rank_best WHERE userId=? AND gameId=?').bind(userId,run.gameId).first();return json({accepted:true,score:final.score,bestScore:best.score,improved:committed[pays?4:3].meta.changes>0,replayed:true,...(run.gameId==='jump'?{coins:{balance:await coinBalance(db,userId),credited:(committed[5]?.results||[]).reduce((sum:any,r:any)=>sum+r.amount,0)}}:{}),...(pays?{coins:await milestoneReceipt(db,data.runId,userId,award?committed[6]:null)}:{}),progress:await progressFor(db,data.runId,userId),viewerScope:(await auth.viewer?.())?.scope});
}
