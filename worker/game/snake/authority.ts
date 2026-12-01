import {snakeSummary} from './service';
import './authority-engine.js';
import {coinSnapshot} from '../src/coins';
const E=(globalThis as any).SnakeAuthorityEngine;
export const ENGINE='snake-authority-v2-828bddb6',ARMOR_ENGINE='snake-authority-v3-armor1',DEFERRED_ENGINE='snake-authority-v5-deferred1',COMBAT_ENGINE='snake-authority-v6-combat2',MOVEMENT_ENGINE='snake-authority-v7-hold1';
const deferredVersion=(v:string)=>v===DEFERRED_ENGINE||v===COMBAT_ENGINE||v===MOVEMENT_ENGINE;
const UUID=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/,TOKEN=/^[a-f0-9]{64}$/;
const CLOCK="CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)";
const LIVE=`EXISTS(SELECT 1 FROM session WHERE id=? AND userId=? AND expiresAt>MAX(?,${CLOCK}))`;
const json=(x:any,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie, Origin','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
const hex=(b:Uint8Array)=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const digest=async(s:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
const exact=(x:any,keys:string[])=>Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const id=(x:any)=>typeof x==='string'&&UUID.test(x),integer=(x:any)=>Number.isSafeInteger(x)&&x>=0;
async function proof(secret:string,sid:string,rid:string){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode('snake-authority-proof-v2\n'+sid+'\n'+rid))));}
const receiptWindows=new Map<string,{at:number,count:number}>();
const state=(row:any)=>({paused:row.closeId==='paused',submissionDeadline:row.submissionDeadline??null,deadlineRemainingMs:deferredVersion(row.engineVersion)?Math.max(0,(row.submissionDeadline??0)-Date.now()):null,runId:row.runId,engineVersion:row.engineVersion,tick:row.tick,maxTicks:432000,revision:row.revision,pendingAck:row.pendingAck,status:row.status,snapshot:JSON.parse(row.stateJSON)});
export async function handleAuthority(path:string,ctx:any){
 // NewPlay v2: paid escape (NewCoin spend) is disabled; pickups and authoritative replay stay on.
 if(['/snake/authority/reserve','/snake/authority/activate','/snake/authority/cancel'].includes(path))return json({error:'spend_disabled'},409);
 const preparing=path==='/snake/authority/prepare';let preparedInput;if(preparing){preparedInput=await ctx.input(2048);if(!exact(preparedInput,['startId',...(Object.hasOwn(preparedInput,'rules')?['rules']:[])])||!id(preparedInput.startId)||(Object.hasOwn(preparedInput,'rules')&&!['armor-v1','escape-deferred-v1','combat-v2','hold-v1'].includes(preparedInput.rules)))return json({error:'invalid_request'},400);}
 const viewer=await ctx.viewer();if(!viewer)return preparing?json({authenticated:false,run:null,coins:null}):json({error:'unauthorized'},401);if(preparing)path='/snake/authority/start';
 const {userId,sessionId,scope}=viewer,db=ctx.db,now=ctx.now??Date.now,at=now(),keyFor=(rid:string)=>proof(ctx.secret,sessionId,rid),args=[sessionId,userId,at];
 const expire=async(row:any)=>{if(!deferredVersion(row?.engineVersion))return;await db.prepare(`UPDATE snake_authority_run SET status='closed',closeId='deadline-expired' WHERE runId=? AND userId=? AND sessionId=? AND revision=? AND status='active' AND COALESCE(closeId,'')<>'paused' AND (submissionDeadline IS NULL OR submissionDeadline<=MAX(?,${CLOCK})) AND ${LIVE}`).bind(row.runId,userId,sessionId,row.revision,at,...args).run();};
 const current=()=>db.prepare("SELECT * FROM snake_authority_run WHERE userId=? AND sessionId=? AND status='active'").bind(userId,sessionId).first();
 const respond=async(row:any,extra:any={})=>{if(!await db.prepare(`SELECT 1 AS present FROM session WHERE id=? AND userId=? AND expiresAt>MAX(?,${CLOCK})`).bind(sessionId,userId,now()).first())return json({error:'viewer_changed'},409);let settlement;if(row&&JSON.parse(row.stateJSON).ended){const personal=await snakeSummary(db,userId,ctx.filterRows??(async(rows:any[])=>rows));const result=await db.prepare('SELECT score,improved FROM snake_result WHERE runId=? AND userId=?').bind(row.runId,userId).first();if(result)settlement={accepted:true,gameId:'snake',score:result.score,bestScore:personal.bestScore,bestRank:personal.rank,improved:!!result.improved,viewerScope:scope};}
 const pending=row?.pendingAck?await db.prepare('SELECT opId,createdAt,paidJSON FROM snake_authority_op WHERE opId=? AND runId=? AND userId=?').bind(row.pendingAck,row.runId,userId).first():null;return json({...extra,...(deferredVersion(row?.engineVersion)&&pending&&!extra.receipt?{receipt:{opId:pending.opId,status:'accepted',debit:JSON.parse(pending.paidJSON).length*2,acceptedAt:pending.createdAt}}:{}),...(preparing?{readyForMs:row?Math.max(0,row.expiresAt-now()):0,authenticated:true,user:{viewerScope:scope},snakeWallet:{balance:true,spend:false,pickups:true,protocol:'snake-authority-v2',reserveAtLiveTick:true}}:{}),effectCommitted:!!pending&&JSON.parse(pending.paidJSON).length>0,...(settlement?{settlement}:{}),viewerScope:scope,coins:await coinSnapshot(db,userId),...(row?{run:state(row),key:await keyFor(row.runId),holds:(await db.prepare("SELECT activationId,status,expiresAt FROM snake_coin_hold WHERE runId=? AND userId=? AND sessionId=? AND status='held' ORDER BY createdAt LIMIT 16").bind(row.runId,userId,sessionId).all()).results}:{run:null})});};
 // A committed, unconsumed effect belongs to its account, not a dead login.
 // Only a newly authenticated owner may adopt it, after the exact old session
 // has expired/revoked. The debit journal is immutable and is never refunded.
 const adopt=async()=>{
  const rows=(await db.prepare("SELECT runId,sessionId,keyHash,revision,stateJSON FROM snake_authority_run WHERE userId=? AND sessionId<>? AND status='active' AND benefitActive=1 ORDER BY createdAt LIMIT 17").bind(userId,sessionId).all()).results;
  for(const old of rows.slice(0,16)){
   if(await db.prepare(`SELECT 1 AS present FROM session WHERE id=? AND userId=? AND expiresAt>MAX(?,${CLOCK})`).bind(old.sessionId,userId,at).first())continue;
   const snapshot=JSON.parse(old.stateJSON);if(snapshot.ended||!(snapshot.phaseUntil>snapshot.t||(snapshot.escapeExitBody!==null&&snapshot.escapeExitUntil>snapshot.t)))return{error:'recovery_state_unavailable'};
   const newHash=await digest(await keyFor(old.runId)),revision=old.revision+1;
   const gate="EXISTS(SELECT 1 FROM snake_authority_run WHERE runId=? AND userId=? AND sessionId=? AND keyHash=? AND revision=? AND benefitActive=1 AND status='active')";
   const adopted=[old.runId,userId,sessionId,newHash,revision];
   await db.batch([
    db.prepare(`UPDATE snake_authority_run SET sessionId=?,keyHash=?,revision=?,expiresAt=MAX(expiresAt,?+120000) WHERE runId=? AND userId=? AND sessionId=? AND keyHash=? AND revision=? AND benefitActive=1 AND status='active' AND ${LIVE} AND NOT EXISTS(SELECT 1 FROM session WHERE id=? AND userId=? AND expiresAt>MAX(?,${CLOCK})) AND NOT EXISTS(SELECT 1 FROM snake_authority_run WHERE userId=? AND sessionId=? AND status='active')`).bind(sessionId,newHash,revision,at,old.runId,userId,old.sessionId,old.keyHash,old.revision,...args,old.sessionId,userId,at,userId,sessionId),
    db.prepare(`UPDATE snake_run SET sessionId=?,keyHash=?,expiresAt=MAX(expiresAt,?+120000) WHERE runId=? AND userId=? AND sessionId=? AND score IS NULL AND ${gate}`).bind(sessionId,newHash,at,old.runId,userId,old.sessionId,...adopted),
    db.prepare(`UPDATE snake_coin_hold SET status='canceled' WHERE runId=? AND userId=? AND sessionId=? AND status='held' AND ${gate}`).bind(old.runId,userId,old.sessionId,...adopted)
   ]);
   const row=await current();return row?{row,adopted:true}:{error:'recovery_changed'};
  }
  return rows.length>16?{error:'recovery_budget'}:{row:null};
 };
 const releaseAbandoned=()=>db.prepare(`UPDATE snake_coin_hold SET status='canceled' WHERE activationId IN(SELECT h.activationId FROM snake_coin_hold h WHERE h.userId=? AND h.status='held' AND (h.expiresAt<=MAX(?,${CLOCK}) OR NOT EXISTS(SELECT 1 FROM session old WHERE old.id=h.sessionId AND old.userId=h.userId AND old.expiresAt>MAX(?,${CLOCK}))) ORDER BY h.createdAt LIMIT 16) AND ${LIVE}`).bind(userId,at,at,...args).run();
 if(path==='/snake/authority/receipt'){
  const q=ctx.query;if(!q||!id(q.get('runId'))||q.getAll('runId').length!==1||q.getAll('opId').length>1||(q.has('opId')&&!id(q.get('opId')))||[...q.keys()].some(k=>!['runId','opId'].includes(k)))return json({error:'invalid_request'},400);
  const key=sessionId,window=receiptWindows.get(key);for(const[k,v]of receiptWindows)if(at-v.at>60000)receiptWindows.delete(k);if(window&&at-window.at<60000){if(++window.count>60)return json({error:'rate_limited'},429);}else{if(receiptWindows.size>=1024)return json({error:'temporarily_unavailable'},503);receiptWindows.set(key,{at,count:1});}
  const row=await db.prepare('SELECT * FROM snake_authority_run WHERE runId=? AND userId=? AND sessionId=?').bind(q.get('runId'),userId,sessionId).first();if(!row)return json({error:'run_unavailable'},404);
  const op=q.has('opId')?await db.prepare('SELECT opId,createdAt,paidJSON FROM snake_authority_op WHERE opId=? AND runId=? AND userId=?').bind(q.get('opId'),row.runId,userId).first():null;
  const ended=JSON.parse(row.stateJSON).ended,result=ended?await db.prepare('SELECT 1 AS present FROM snake_result WHERE runId=? AND userId=?').bind(row.runId,userId).first():null;
  const expired=deferredVersion(row.engineVersion)&&row.closeId!=='paused'&&(!row.submissionDeadline||row.submissionDeadline<=at||row.closeId==='deadline-expired');const rejected=String(row.closeId||'').startsWith('spend-rejected:');
  return respond(row,{receipt:{opId:op?.opId??q.get('opId')??null,status:op||result?'accepted':rejected?'rejected':expired?'expired':row.closeId==='paused'?'paused':row.status==='closed'?'closed':'pending',debit:op?JSON.parse(op.paidJSON).length*2:0,acceptedAt:op?.createdAt??null,remainingEligible:row.status==='active'&&!expired&&!rejected}});
 }
 if(path==='/snake/authority/current'){return respond(await current());}
 const data=preparing?{...preparedInput,viewerScope:scope}:await ctx.input(20000);if(Object.hasOwn(data,'ackId')&&data.ackId!==null&&!id(data.ackId))return json({error:'invalid_request'},400);const ackKeys=Object.hasOwn(data,'ackId')?['ackId']:[];if(data.viewerScope!==scope)return json({error:'viewer_changed'},409);
 if(path==='/snake/authority/recover'){
  if(!exact(data,['viewerScope']))return json({error:'invalid_request'},400);
  // Expired *unconsumed* holds can be released by the authenticated owner even
  // after the original session is gone. Committed effects can never be refunded.
  await releaseAbandoned();
  const existing=await current();if(existing)return respond(existing);const recovered=await adopt();if(recovered.error)return json({error:recovered.error},409);return respond(recovered.row,{adopted:!!recovered.adopted});
 }
 if(path==='/snake/authority/start'){
  if(preparing)await releaseAbandoned();
  if(!exact(data,['viewerScope','startId',...(Object.hasOwn(data,'rules')?['rules']:[])])||!id(data.startId)||(Object.hasOwn(data,'rules')&&!['armor-v1','escape-deferred-v1','combat-v2','hold-v1'].includes(data.rules)))return json({error:'invalid_request'},400);
  let old=await current();if(deferredVersion(old?.engineVersion)&&old.closeId!=='paused'&&!JSON.parse(old.stateJSON).ended&&(!old.submissionDeadline||old.submissionDeadline<=at)){await expire(old);old=await current();}if(preparing&&old&&old.tick===0&&old.pendingAck===null&&old.expiresAt<at+60000){await db.prepare(`UPDATE snake_authority_run SET status='closed' WHERE runId=? AND userId=? AND sessionId=? AND revision=? AND tick=0 AND pendingAck IS NULL AND ${LIVE} AND NOT EXISTS(SELECT 1 FROM snake_authority_op WHERE runId=?) AND NOT EXISTS(SELECT 1 FROM snake_coin_debit WHERE runId=?) AND NOT EXISTS(SELECT 1 FROM snake_coin_hold WHERE runId=? AND status='held')`).bind(old.runId,userId,sessionId,old.revision,...args,old.runId,old.runId,old.runId).run();old=await current();}if(old){if((old.engineVersion===MOVEMENT_ENGINE&&data.rules!=='hold-v1')||(old.engineVersion===COMBAT_ENGINE&&!['combat-v2','hold-v1'].includes(data.rules))||(old.engineVersion===DEFERRED_ENGINE&&!['escape-deferred-v1','combat-v2','hold-v1'].includes(data.rules)))return json({error:'client_update_required'},409);if(preparing&&(old.pendingAck||JSON.parse(old.stateJSON).phaseUntil>JSON.parse(old.stateJSON).t))await db.prepare(`UPDATE snake_authority_run SET expiresAt=MAX(expiresAt,?+120000) WHERE runId=? AND userId=? AND sessionId=? AND revision=? AND ${LIVE}`).bind(at,old.runId,userId,sessionId,old.revision,...args).run();return respond(await current(),{recovered:true});}const recovered=await adopt();if(recovered.error)return json({error:recovered.error},409);if(recovered.row)return respond(recovered.row,{recovered:true,adopted:true});
  if(data.rules==='hold-v1'&&(ctx.movementStarts!==true||ctx.combatStarts!==true||ctx.deferredStarts!==true))return respond(null,{deferredEntryPaused:true});
  if(data.rules==='combat-v2'&&(ctx.combatStarts!==true||ctx.deferredStarts!==true))return respond(null,{deferredEntryPaused:true});
  if(data.rules==='escape-deferred-v1'&&ctx.deferredStarts!==true)return respond(null,{deferredEntryPaused:true});
  const runId=data.startId,key=await keyFor(runId),keyHash=await digest(key),seed=ctx.seed?ctx.seed():crypto.getRandomValues(new Uint32Array(1))[0],engineVersion=data.rules==='hold-v1'?MOVEMENT_ENGINE:data.rules==='combat-v2'?COMBAT_ENGINE:data.rules==='escape-deferred-v1'?DEFERRED_ENGINE:data.rules==='armor-v1'?ARMOR_ENGINE:ENGINE,s=E.create({seed,ai:8,armor:engineVersion!==ENGINE,escape:deferredVersion(engineVersion),combat:[COMBAT_ENGINE,MOVEMENT_ENGINE].includes(engineVersion),movement:engineVersion===MOVEMENT_ENGINE});
  await db.batch([db.prepare(`INSERT INTO snake_authority_run(runId,userId,sessionId,keyHash,engineVersion,seed,stateJSON,tick,revision,pendingAck,status,createdAt,expiresAt,submissionDeadline)
   SELECT ?,?,?,?,?,?,?,0,0,NULL,'active',?,?,CASE WHEN ? THEN MAX(?,${CLOCK})+20000 ELSE NULL END WHERE ${LIVE}
   AND NOT EXISTS(SELECT 1 FROM snake_authority_run WHERE userId=? AND sessionId=? AND status='active') ON CONFLICT DO NOTHING`).bind(runId,userId,sessionId,keyHash,engineVersion,seed,JSON.stringify(E.snapshot(s)),at,at+7200000,deferredVersion(engineVersion)?1:0,at,...args,userId,sessionId),
  db.prepare(`INSERT INTO snake_run(runId,userId,sessionId,keyHash,createdAt,expiresAt) SELECT runId,userId,sessionId,keyHash,createdAt,expiresAt FROM snake_authority_run WHERE runId=? AND userId=? AND sessionId=? AND status='active' AND ${LIVE} ON CONFLICT DO NOTHING`).bind(runId,userId,sessionId,...args)]);
  const row=await current();return row?respond(row,{recovered:row.runId!==runId}):json({error:'viewer_changed'},409);
 }
 const common=['viewerScope','runId','key'];if(!id(data.runId)||typeof data.key!=='string'||!TOKEN.test(data.key))return json({error:'invalid_request'},400);
 const keyHash=await digest(data.key),own=[data.runId,userId,sessionId,keyHash];
 const get=()=>db.prepare('SELECT * FROM snake_authority_run WHERE runId=? AND userId=? AND sessionId=? AND keyHash=?').bind(...own).first();
 let row=await get();if(!row)return json({error:'run_unavailable'},404);if(![ENGINE,ARMOR_ENGINE,DEFERRED_ENGINE,COMBAT_ENGINE,MOVEMENT_ENGINE].includes(row.engineVersion))return json({error:'engine_version_unavailable'},409);
 if(path==='/snake/authority/pause'){
  if(!deferredVersion(row.engineVersion)||!exact(data,[...common,'revision','ackId'])||!integer(data.revision))return json({error:'invalid_request'},400);
  await db.prepare(`UPDATE snake_authority_run SET closeId='paused',submissionDeadline=NULL,revision=revision+1,pendingAck=NULL WHERE runId=? AND userId=? AND sessionId=? AND keyHash=? AND revision=? AND (pendingAck IS NULL OR pendingAck=?) AND status='active' AND submissionDeadline>MAX(?,${CLOCK}) AND ${LIVE}`).bind(...own,data.revision,data.ackId,at,...args).run();const paused=await get();return paused.closeId==='paused'?respond(paused):json({error:'pause_not_confirmed',reconcileOnly:true},409);
 }
 if(path==='/snake/authority/resume'){
  if(!exact(data,common))return json({error:'invalid_request'},400);
  if(deferredVersion(row.engineVersion)&&row.closeId==='paused'){await db.prepare(`UPDATE snake_authority_run SET closeId=NULL,revision=revision+1,submissionDeadline=MAX(?,${CLOCK})+20000 WHERE runId=? AND userId=? AND sessionId=? AND keyHash=? AND revision=? AND closeId='paused' AND status='active' AND expiresAt>MAX(?,${CLOCK}) AND ${LIVE}`).bind(at,...own,row.revision,at,...args).run();return respond(await get());}
  // A persisted unacknowledged benefit is recoverable rather than wall-clock
  // simulated away. Extend only its recovery window; no credit or refund.
  if(row.pendingAck||JSON.parse(row.stateJSON).phaseUntil>JSON.parse(row.stateJSON).t)await db.prepare(`UPDATE snake_authority_run SET expiresAt=MAX(expiresAt,?+120000) WHERE runId=? AND userId=? AND sessionId=? AND keyHash=? AND ${LIVE}`).bind(at,...own,...args).run();
  return respond(await get());
 }
 if(path==='/snake/authority/ack'){
  if(!exact(data,[...common,'opId'])||!id(data.opId))return json({error:'invalid_request'},400);
  if(row.pendingAck&&row.pendingAck!==data.opId)return json({error:'ack_changed'},409);
  await db.prepare(`UPDATE snake_authority_run SET pendingAck=NULL WHERE runId=? AND userId=? AND sessionId=? AND keyHash=? AND pendingAck=? AND ${LIVE}`).bind(...own,data.opId,...args).run();return respond(await get());
 }
 if(path==='/snake/authority/close'){
  if(!exact(data,[...common,'revision','closeId',...ackKeys])||!integer(data.revision)||!id(data.closeId))return json({error:'invalid_request'},400);
  if(row.pendingAck&&row.pendingAck!==data.ackId)return respond(row,{error:'recover_required'}).then(async r=>new Response(r.body,{status:409,headers:r.headers}));
  await db.batch([
   db.prepare(`UPDATE snake_authority_run SET status='closed',pendingAck=NULL,closeId=? WHERE runId=? AND userId=? AND sessionId=? AND keyHash=? AND revision=? AND (pendingAck IS NULL OR pendingAck=?) AND status='active' AND ${LIVE}`).bind(data.closeId,...own,data.revision,data.ackId??null,...args),
   db.prepare("UPDATE snake_coin_hold SET status='canceled' WHERE runId=? AND userId=? AND status='held' AND EXISTS(SELECT 1 FROM snake_authority_run WHERE runId=? AND status='closed' AND closeId=?)").bind(data.runId,userId,data.runId,data.closeId)
  ]);row=await get();return row.status==='closed'?respond(row):json({error:'revision_changed'},409);
 }
 if(path==='/snake/authority/reserve'){
  if(deferredVersion(row.engineVersion))return json({error:'reservation_not_supported'},409);
  if(!exact(data,[...common,'revision','activationId',...ackKeys])||!integer(data.revision)||!id(data.activationId))return json({error:'invalid_request'},400);
  const prior=await db.prepare('SELECT status,expiresAt FROM snake_coin_hold WHERE activationId=? AND runId=? AND userId=? AND sessionId=?').bind(data.activationId,data.runId,userId,sessionId).first();
  if(prior)return respond(row,{reservation:{activationId:data.activationId,...prior,validForMs:Math.max(0,prior.expiresAt-at)}});
  const s=JSON.parse(row.stateJSON);if(row.tick>432000-54)return json({error:'run_limit'},409);if(s.ended)return json({error:'run_ended'},409);
  await db.prepare(`INSERT INTO snake_coin_hold(activationId,userId,runId,sessionId,amount,status,createdAt,expiresAt)
   SELECT ?,r.userId,r.runId,r.sessionId,2,'held',?,? FROM snake_authority_run r
   WHERE r.runId=? AND r.userId=? AND r.sessionId=? AND r.keyHash=? AND r.status='active' AND r.tick<=431946 AND json_extract(r.stateJSON,'$.ended')=0 AND r.expiresAt>MAX(?,${CLOCK}) AND ${LIVE}
   AND NOT EXISTS(SELECT 1 FROM snake_coin_debit WHERE activationId=?)
   AND (SELECT COALESCE(SUM(amount),0) FROM game_coin_event WHERE userId=r.userId)+(SELECT COALESCE(SUM(amount),0) FROM snake_coin_credit WHERE userId=r.userId)-(SELECT COALESCE(SUM(amount),0) FROM snake_coin_debit WHERE userId=r.userId)-(SELECT COALESCE(SUM(amount),0) FROM snake_coin_hold WHERE userId=r.userId AND status='held')>=2
   ON CONFLICT DO NOTHING`).bind(data.activationId,at,at+30000,...own,at,...args,data.activationId).run();
  const hold=await db.prepare('SELECT status,expiresAt FROM snake_coin_hold WHERE activationId=? AND runId=? AND userId=? AND sessionId=?').bind(data.activationId,data.runId,userId,sessionId).first();if(hold)return respond(await get(),{reservation:{activationId:data.activationId,...hold,validForMs:Math.max(0,hold.expiresAt-at)}});const latest=await get();return json({error:!latest||latest.status!=='active'?'run_unavailable':JSON.parse(latest.stateJSON).ended?'run_ended':(await coinSnapshot(db,userId)).available<2?'insufficient_balance':'reservation_unavailable'},409);
 }
 if(path==='/snake/authority/cancel'){
  if(deferredVersion(row.engineVersion))return json({error:'reservation_not_supported'},409);
  if(!exact(data,[...common,'activationId'])||!id(data.activationId))return json({error:'invalid_request'},400);
  await db.prepare(`INSERT INTO snake_coin_hold(activationId,userId,runId,sessionId,amount,status,createdAt,expiresAt) SELECT ?,?,?,?,2,'canceled',?,? WHERE ${LIVE} ON CONFLICT DO NOTHING`).bind(data.activationId,userId,data.runId,sessionId,at,at,...args).run();
  await db.prepare(`UPDATE snake_coin_hold SET status='canceled' WHERE activationId=? AND runId=? AND userId=? AND sessionId=? AND status='held' AND ${LIVE}`).bind(data.activationId,data.runId,userId,sessionId,...args).run();
  const hold=await db.prepare('SELECT status FROM snake_coin_hold WHERE activationId=? AND runId=? AND userId=? AND sessionId=?').bind(data.activationId,data.runId,userId,sessionId).first();if(!hold)return json({error:'reservation_unavailable'},404);if(hold.status==='committed')return json({error:'already_committed'},409);return respond(await get(),{canceled:true});
 }
 const deferred=deferredVersion(row.engineVersion);
 const activationOnly=path==='/snake/authority/activate';if(deferred&&activationOnly)return json({error:'use_recorded_input'},409);
 if(path!=='/snake/authority/advance'&&!activationOnly)return json({error:'not_found'},404);
 const expected=[...common,'revision','opId',activationOnly?'activationId':'steps',...(activationOnly&&Object.hasOwn(data,'steps')?['steps']:[]),...ackKeys];
 if(!exact(data,expected)||!id(data.opId)||!integer(data.revision)||(activationOnly&&!id(data.activationId))||((!activationOnly||Object.hasOwn(data,'steps'))&&(!Array.isArray(data.steps)||data.steps.length>120)))return json({error:'invalid_request'},400);

 const steps:any[]=[];for(const x of (data.steps??[])){if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).some(k=>!['target','free','paid',...(row.engineVersion===MOVEMENT_ENGINE?['boost']:[])].includes(k))||typeof x.target!=='number'||!Number.isFinite(x.target)||x.target< -Math.PI||x.target>Math.PI||(Object.hasOwn(x,'free')&&typeof x.free!=='boolean')||(Object.hasOwn(x,'boost')&&typeof x.boost!=='boolean')||(row.engineVersion===MOVEMENT_ENGINE&&Object.hasOwn(x,'free'))||(Object.hasOwn(x,'paid')&&!id(x.paid)))return json({error:'invalid_steps'},400);steps.push({target:x.target,...(x.boost===true?{boost:true}:{}),...(x.free===true?{free:true}:{}),...(x.paid?{paid:x.paid}:{})});}
 const requestHash=await digest(JSON.stringify({revision:data.revision,steps,...(activationOnly?{activationId:data.activationId}:{})}));
 const oldOp=await db.prepare('SELECT requestHash,revision,paidJSON,createdAt FROM snake_authority_op WHERE opId=? AND runId=? AND userId=? AND sessionId=?').bind(data.opId,data.runId,userId,sessionId).first();
 if(oldOp){if(oldOp.requestHash!==requestHash)return json({error:'operation_changed'},409);return respond(row,{accepted:true,duplicate:true,acceptedRevision:oldOp.revision,...(deferred?{receipt:{opId:data.opId,status:'accepted',debit:JSON.parse(oldOp.paidJSON).length*2,acceptedAt:oldOp.createdAt}}:{})});}
 if(deferred&&row.closeId==='paused')return json({error:'resume_required',reconcileOnly:true},409);
 if(deferred&&(!row.submissionDeadline||row.submissionDeadline<=at)){await expire(row);return json({error:'submission_expired',reconcileOnly:true},410);}
 if(deferred&&row.status==='closed')return json({error:'round_not_eligible',reconcileOnly:true},409);
 if(row.status!=='active'||row.revision!==data.revision)return json({error:'revision_changed'},409);if(row.pendingAck&&row.pendingAck!==data.ackId)return json({error:'recover_required'},409);if(row.expiresAt<=at)return json({error:'run_expired'},410);
 if(row.tick+steps.length>432000)return json({error:'run_limit'},409);if(activationOnly&&row.tick+steps.length>432000-54)return json({error:'spend_time_limit'},409);if(row.tick+steps.length>Math.floor(Math.max(0,at-row.createdAt)*60/1000)+3)return json({error:'clock_budget'},409);
 const s=E.restore(JSON.parse(row.stateJSON)),paid:string[]=[],pickups:string[]=[];let stepNo=0;

 for(const x of steps){if(s.ended)return json({error:'steps_after_end'},400);if(x.paid)return json({error:'spend_disabled'},409);if(x.paid){if(row.tick+stepNo>432000-(deferred?65:54))return json({error:'spend_time_limit'},409);if(paid.includes(x.paid))return json({error:'duplicate_activation'},400);if(deferred){if(paid.length>=2)return json({error:'paid_batch_limit'},400);}else{const h=await db.prepare("SELECT status,expiresAt FROM snake_coin_hold WHERE activationId=? AND runId=? AND userId=? AND sessionId=?").bind(x.paid,data.runId,userId,sessionId).first();if(!h||h.status!=='held'||h.expiresAt<=at)return json({error:'invalid_reservation'},409);}if(!E.dash(s,true,2))return json({error:'invalid_activation'},409);paid.push(x.paid);}if(x.free)E.dash(s,false);stepNo++;for(const event of E.step(s,1/60,{target:x.target,boost:x.boost===true}))if(event.type==='coin')pickups.push(event.pickupId+'@'+(row.tick+stepNo));}
 let autoPaid:string|null=null;
 if(activationOnly){
  if(paid.includes(data.activationId))return json({error:'duplicate_activation'},400);
  const h=await db.prepare("SELECT status,expiresAt FROM snake_coin_hold WHERE activationId=? AND runId=? AND userId=? AND sessionId=?").bind(data.activationId,data.runId,userId,sessionId).first();
  if(h){if(h.status!=='held'||h.expiresAt<=at)return json({error:'invalid_reservation'},409);}
  else{if((await coinSnapshot(db,userId)).available<2)return json({error:'insufficient_balance'},409);autoPaid=data.activationId;}
  if(!E.dash(s,true,2))return json({error:'run_ended'},409);paid.push(data.activationId);
 }
 // Empty-step activation is allowed only to make the FULL900ms benefit durable
 // before the client resumes simulation. It cannot generate pickups or time.
 if(!steps.length&&!activationOnly)return json({error:'empty_steps'},400);
 const snapshot=E.snapshot(s),stateJSON=JSON.stringify(snapshot);if(new TextEncoder().encode(stateJSON).length>524288)return json({error:'snapshot_budget'},503);
 const availableSql=`(SELECT COALESCE(SUM(amount),0) FROM game_coin_event WHERE userId=?)+(SELECT COALESCE(SUM(amount),0) FROM snake_coin_credit WHERE userId=?)-(SELECT COALESCE(SUM(amount),0) FROM snake_coin_debit WHERE userId=?)-(SELECT COALESCE(SUM(amount),0) FROM snake_coin_hold WHERE userId=? AND status='held')`;
 const holdCheck=deferred?paid.map(()=>`NOT EXISTS(SELECT 1 FROM snake_coin_debit WHERE activationId=?)`).join(' AND ')+(paid.length?` AND (${availableSql})>=?`:''):paid.map(id=>id===autoPaid?`NOT EXISTS(SELECT 1 FROM snake_coin_hold WHERE activationId=?) AND NOT EXISTS(SELECT 1 FROM snake_coin_debit WHERE activationId=?) AND (${availableSql})>=2`:`EXISTS(SELECT 1 FROM snake_coin_hold WHERE activationId=? AND runId=? AND userId=? AND sessionId=? AND status='held' AND expiresAt>MAX(?,${CLOCK}))`).join(' AND ');
 const holdArgs=deferred?[...paid,...(paid.length?[userId,userId,userId,userId,paid.length*2]:[])]:paid.flatMap(id=>id===autoPaid?[id,id,userId,userId,userId,userId]:[id,data.runId,userId,sessionId,at]);

 const gate=`EXISTS(SELECT 1 FROM snake_authority_op WHERE opId=? AND runId=? AND userId=? AND sessionId=? AND requestHash=? AND revision=?) AND EXISTS(SELECT 1 FROM snake_authority_run WHERE runId=? AND revision=? AND pendingAck=?)`;
 const gateArgs=[data.opId,data.runId,userId,sessionId,requestHash,row.revision+1,data.runId,row.revision+1,data.opId];
 const writes=[
  db.prepare(`INSERT INTO snake_authority_op(opId,userId,runId,sessionId,requestHash,revision,paidJSON,creditedJSON,createdAt) SELECT ?,?,?,?,?,?,?,?,MAX(?,${CLOCK}) WHERE EXISTS(SELECT 1 FROM snake_authority_run WHERE runId=? AND userId=? AND sessionId=? AND keyHash=? AND revision=? AND (pendingAck IS NULL OR pendingAck=?) AND status='active' AND expiresAt>MAX(?,${CLOCK})) AND ${LIVE}${deferred?` AND EXISTS(SELECT 1 FROM snake_authority_run deadlineRun WHERE deadlineRun.runId=? AND deadlineRun.submissionDeadline>MAX(?,${CLOCK}))`:''}${paid.length?' AND '+holdCheck:''} ON CONFLICT DO NOTHING`).bind(data.opId,userId,data.runId,sessionId,requestHash,row.revision+1,JSON.stringify(paid),JSON.stringify(pickups),at,...own,row.revision,data.ackId??null,at,...args,...(deferred?[data.runId,at]:[]),...holdArgs),
  db.prepare(`UPDATE snake_authority_run SET stateJSON=?,benefitActive=?,tick=?,revision=?,pendingAck=?,submissionDeadline=CASE WHEN engineVersion=? THEN MAX(?,${CLOCK})+20000 ELSE submissionDeadline END WHERE runId=? AND userId=? AND sessionId=? AND keyHash=? AND revision=? AND EXISTS(SELECT 1 FROM snake_authority_op WHERE opId=? AND runId=? AND userId=? AND sessionId=? AND requestHash=? AND revision=?)`).bind(stateJSON,!s.ended&&(s.phaseUntil>s.t||(s.escapeExitBody!==null&&s.escapeExitUntil>s.t))?1:0,row.tick+steps.length,row.revision+1,data.opId,DEFERRED_ENGINE,at,...own,row.revision,data.opId,data.runId,userId,sessionId,requestHash,row.revision+1)
 ];
 if(!deferred&&autoPaid)writes.push(db.prepare(`INSERT INTO snake_coin_hold(activationId,userId,runId,sessionId,amount,status,createdAt,expiresAt) SELECT ?,?,?,?,2,'held',?,? WHERE ${gate}`).bind(autoPaid,userId,data.runId,sessionId,at,at+30000,...gateArgs));
 for(const id of paid){writes.push(db.prepare(`INSERT INTO snake_coin_debit(activationId,userId,runId,sessionId,keyHash,amount,durationMs,createdAt) SELECT ?,?,?,?, ?,2,900,? WHERE ${gate}${deferred?'':" AND EXISTS(SELECT 1 FROM snake_coin_hold WHERE activationId=? AND status='held')"}`).bind(id,userId,data.runId,sessionId,keyHash,at,...gateArgs,...(deferred?[]:[id])));if(!deferred)writes.push(db.prepare(`UPDATE snake_coin_hold SET status='committed' WHERE activationId=? AND status='held' AND ${gate}`).bind(id,...gateArgs));}
 for(const pickup of [...new Set(pickups)])writes.push(db.prepare(`INSERT INTO snake_coin_credit(eventId,userId,runId,pickupId,amount,createdAt) SELECT ?,?,?,?,1,? WHERE ${gate} ON CONFLICT DO NOTHING`).bind('snake:'+data.runId+':'+pickup,userId,data.runId,pickup,at,...gateArgs));
 if(s.ended){
  writes.push(db.prepare(`UPDATE snake_run SET score=?,finalizedAt=? WHERE runId=? AND userId=? AND sessionId=? AND keyHash=? AND score IS NULL AND ${gate}`).bind(s.score,at,...own,...gateArgs));
  writes.push(db.prepare(`INSERT INTO snake_result(runId,userId,score,improved) SELECT r.runId,r.userId,r.score,CASE WHEN r.score>COALESCE(b.score,0) THEN 1 ELSE 0 END FROM snake_run r LEFT JOIN snake_best b ON b.userId=r.userId WHERE r.runId=? AND r.userId=? AND r.score IS NOT NULL AND ${gate} ON CONFLICT(runId) DO NOTHING`).bind(data.runId,userId,...gateArgs));
  writes.push(db.prepare(`INSERT INTO snake_best(userId,score,resultOrder) SELECT q.userId,q.score,q.resultOrder FROM snake_result q WHERE q.runId=? AND q.userId=? AND q.score>0 AND q.improved=1 AND ${gate} ON CONFLICT(userId) DO UPDATE SET score=excluded.score,resultOrder=excluded.resultOrder WHERE excluded.score>snake_best.score`).bind(data.runId,userId,...gateArgs));
 }
 await db.batch(writes);
 const accepted=await db.prepare('SELECT requestHash,revision,paidJSON,createdAt FROM snake_authority_op WHERE opId=? AND runId=? AND userId=? AND sessionId=?').bind(data.opId,data.runId,userId,sessionId).first();
 if(!accepted||accepted.requestHash!==requestHash){
  // A valid played trace that lost the account-wide funds race cannot become
  // an accepted free benefit. Close only this exact unchanged V5 run; no debit,
  // credit, result or historical best write accompanies the rejection.
  if(deferred){await expire(await get());const x=await get();if(x.closeId==='deadline-expired')return json({error:'submission_expired',reconcileOnly:true},410);}
  if(deferred&&paid.length){await db.prepare(`UPDATE snake_authority_run SET status='closed',closeId=? WHERE runId=? AND userId=? AND sessionId=? AND keyHash=? AND revision=? AND status='active' AND ${LIVE} AND (${availableSql})<?`).bind('spend-rejected:'+data.opId,...own,row.revision,...args,userId,userId,userId,userId,paid.length*2).run();const rejected=await get();if(rejected.status==='closed'&&rejected.closeId==='spend-rejected:'+data.opId)return json({error:'spend_rejected',eligible:false},409);}
  return json({error:'state_or_reservation_changed'},409);
 }
 return respond(await get(),{accepted:true,acceptedRevision:accepted.revision,...(deferred?{receipt:{opId:data.opId,status:'accepted',debit:JSON.parse(accepted.paidJSON).length*2,acceptedAt:accepted.createdAt}}:{})});
}
