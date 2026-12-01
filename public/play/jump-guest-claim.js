(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory();else root.NewPlayJumpGuest=factory();})(typeof window==='undefined'?globalThis:window,function(){'use strict';

const STORAGE_KEY='newplay.jump.guest-ended.v2', TTL=30*60*1000, MAX_CLOCK_SKEW=2*60*1000, MAX_BYTES=200000, MAX_ENCODED=180000, MAX_INFLATED=3200000, WAIT_MS=1500, CODEC='gzip-json-v1';
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const proof=/^[a-f0-9]{64}$/;
const account=/^[a-z0-9_]{3,24}$/;
const nickname=value=>typeof value==='string'?value.toLowerCase():'';
const bytes=text=>new TextEncoder().encode(text);
const codecOn=run=>Array.isArray(run?.limits?.traceCodecs)&&run.limits.traceCodecs.includes(CODEC);
const gzipSupported=()=>typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
const limitedTrace=trace=>trace?.codec===CODEC&&typeof trace.data==='string'&&trace.data.length<=MAX_ENCODED;
const claimBytes=(run,payload)=>bytes(JSON.stringify({runId:run.runId,key:run.key,claimProof:'0'.repeat(64),...payload})).length;
async function collect(input,transform,max){
 const reader=new Blob([input]).stream().pipeThrough(transform).getReader();let n=0;const pieces=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max){await reader.cancel();throw Error('trace_limit');}pieces.push(value);}}finally{reader.releaseLock();}
 const out=new Uint8Array(n);let cursor=0;for(const chunk of pieces){out.set(chunk,cursor);cursor+=chunk.length;}return out;
}
function base64url(a){
 let binary='';for(let i=0;i<a.length;i+=16384)binary+=String.fromCharCode(...a.subarray(i,i+16384));
 return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function packActions(actions){
 if(!gzipSupported())throw Error('trace_codec_missing');
 const json=bytes(JSON.stringify(actions));if(json.length>MAX_INFLATED)throw Error('trace_limit');
 return {codec:CODEC,data:base64url(await collect(json,new CompressionStream('gzip'),MAX_BYTES))};
}
async function unpackActions(trace){
 if(!gzipSupported()||!limitedTrace(trace)||trace.data.length%4===1||!/^[A-Za-z0-9_-]+$/.test(trace.data))throw Error('bad_trace');
 const binary=atob(trace.data.replace(/-/g,'+').replace(/_/g,'/'));
 const buf=await collect(Uint8Array.from(binary,x=>x.charCodeAt(0)),new DecompressionStream('gzip'),MAX_INFLATED);
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf));
}
// Long authenticated Jump runs use the same exact, bounded wire codec as guest claims.
async function prepareMemberSubmission(run,payload,force=false){
 if(!codecOn(run)||!gzipSupported())return payload; // unopened feature / old browser: keep legacy wire
 const maxBytes=Number.isSafeInteger(run.limits?.maxBytes)&&run.limits.maxBytes>0?Math.min(MAX_BYTES,run.limits.maxBytes):MAX_BYTES;
 if(!force&&bytes(JSON.stringify(payload)).length<=maxBytes)return payload; // ordinary runs stay byte-identical
 let trace;
 try{trace=await packActions(payload.actions);}
 catch(e){if(e?.message!=='trace_limit')throw e;}
 if(!limitedTrace(trace))throw Object.assign(Error('trace_limit'),{status:413});
 const packed={runId:payload.runId,key:payload.key,trace};
 if(bytes(JSON.stringify(packed)).length>maxBytes)throw Object.assign(Error('trace_limit'),{status:413});
 return packed;
}
const deadline=run=>run.localExpiresAt??run.expiresAt;
const ttlFor=gameId=>gameId==='2048'?24*60*60*1000:TTL;
const directionSet=new Set(['left','right','up','down']);
const directionsOK=list=>Array.isArray(list)&&list.length<=20000&&list.every(d=>directionSet.has(d));
function readyRun(run,now=Date.now(),gameId='jump'){
 return !!((gameId==='jump'||gameId==='2048')&&run?.guest===true&&run.gameId===gameId&&
   (gameId==='jump'||(run.rewardPolicy==='2048-milestones-v1'&&Object.keys(run.flags||{}).length===0))&&uuid.test(run.runId||'')&&proof.test(run.key||'')&&
   Number.isInteger(run.seed)&&run.seed>=0&&run.seed<=0xffffffff&&
   Number.isSafeInteger(run.expiresAt)&&Number.isSafeInteger(deadline(run))&&deadline(run)>now&&deadline(run)<=now+ttlFor(gameId)&&
   Math.abs(deadline(run)-run.expiresAt)<=MAX_CLOCK_SKEW&&
   run.flags&&typeof run.flags==='object'&&!Array.isArray(run.flags)&&Object.keys(run.flags).every(k=>['reduced','readableFinal'].includes(k)&&typeof run.flags[k]==='boolean')&&
   !(run.flags.reduced&&run.flags.readableFinal));
}
function cleanRun(run){return {guest:true,gameId:run.gameId,...(run.gameId==='2048'?{rewardPolicy:run.rewardPolicy}:{}),runId:run.runId,key:run.key,seed:run.seed,expiresAt:run.expiresAt,...(run.localExpiresAt===undefined?{}:{localExpiresAt:run.localExpiresAt}),flags:{...run.flags},...(codecOn(run)?{limits:{traceCodecs:[CODEC]}}:{})};}
function scope(session){
 if(session?.authenticated!==true)return null;
 const name=nickname(session.user?.nickname), viewerScope=session.user?.viewerScope, claimProof=session.claimProof;
 return account.test(name)&&proof.test(viewerScope||'')&&proof.test(claimProof||'')?{name,viewerScope,claimProof}:null;
}
function makeRecord(run,actions,bound='',now=Date.now(),gameId='jump'){
 if(!readyRun(run,now,gameId)||!Array.isArray(actions)||actions.length<1||actions.length>100000||(bound&&!account.test(bound)))return null;
 if(gameId==='2048'&&!directionsOK(actions))return null;
 const clean=cleanRun(run), payload=gameId==='2048'?{directions:actions}:{actions};
 const plain=claimBytes(clean,payload)<=MAX_BYTES;
 if(!plain&&(gameId==='2048'||!codecOn(clean)||!gzipSupported()||bytes(JSON.stringify(actions)).length>MAX_INFLATED))return null;
 return {version:2,run:clean,actions,bound,wire:plain?payload:null};
}
function retryable(error){
 return !Number.isInteger(error?.status)||error.status>=500||[408,425,429].includes(error.status);
}
function create({storage, gameId='jump', now=Date.now, delay=(fn,ms)=>setTimeout(fn,ms), cancelDelay=id=>clearTimeout(id), update=()=>{}, notice=()=>{}, confirmed=()=>{}}={}){
 const storageKey=gameId==='2048'?'newplay.2048.guest-ended.v1':STORAGE_KEY;
 let candidate=null, intent=null, job=null, phase='empty', wake=null, start=null;
 const clearWake=()=>{if(wake!==null){cancelDelay(wake);wake=null;}};
 const publish=(next=phase)=>{phase=next;update({phase,eligible:!!candidate,runId:candidate?.run.runId??null});};
 function write(){
   try{
    if(candidate?.wire)storage?.setItem(storageKey,JSON.stringify({version:2,run:candidate.run,bound:candidate.bound,...candidate.wire}));
    else storage?.removeItem(storageKey);
   }catch{}
 }
 function discard(){clearWake();intent=null;job=null;candidate=null;write();publish('empty');}
 function expire(){if(!candidate||deadline(candidate.run)>now())return false;
   if(job&&phase==='sending')return false; // definitive response may arrive after the deadline
   discard();notice('本局保存时间已过，无法再上榜。');return true;
 }
 function scheduleExpiry(){
   clearWake();if(candidate)wake=delay(()=>{wake=null;expire();},Math.max(0,deadline(candidate.run)-now()));
 }
 async function load(){
   try{
     const raw=storage?.getItem(storageKey);if(!raw)return null;
     if(bytes(raw).length>MAX_BYTES+700)throw Error();
     const data=JSON.parse(raw);if(data.version!==2)throw Error();
     const trace=data.trace;
     if(trace&&gameId!=='jump')throw Error();
     const actions=trace?await unpackActions(trace):gameId==='2048'?data.directions:data.actions;
     const record=makeRecord(data.run,actions,data.bound,now(),gameId);if(!record)throw Error();
     if(trace&&codecOn(record.run)&&claimBytes(record.run,{trace})<=MAX_BYTES)record.wire={trace};
     return record;
   }catch{try{storage?.removeItem(storageKey);}catch{}return null;}
 }
 function accept(run,actions,bound='',persistedWire=null){
   const record=makeRecord(run,actions,bound,now(),gameId);if(!record)return false;
   if(persistedWire?.trace&&codecOn(record.run)&&claimBytes(record.run,persistedWire)<=MAX_BYTES)record.wire=persistedWire;
   intent=null;job=null;candidate=record;write();publish(record.wire?'ready':'packing');scheduleExpiry();
   if(!record.wire)void packActions(record.actions).then(trace=>{
     if(candidate!==record||expire())return;
     if(!limitedTrace(trace)||claimBytes(record.run,{trace})>MAX_BYTES)throw Error('trace_limit');
     record.wire={trace};write();publish('ready');
   }).catch(()=>{
     if(candidate!==record)return;
     discard();notice('本局记录过长，当前无法保存到排行榜。');
   });
   return true;
 }
 function accountChanged(){
   if(!candidate)return;
   if(intent||job){intent=null;job=null;publish('ready');notice('账号已变更，请重新确认要保存到的账号。');expire();}
 }
 function cancelAuth(){
   if(!intent)return;intent=null;if(candidate)publish('ready');
 }
 function capStart(api,flags){
   start?.abort();const askedAt=now(),ctrl=new AbortController();start=ctrl;
   let wait;const timeout=new Promise(resolve=>{wait=delay(()=>{ctrl.abort();resolve(null);},WAIT_MS);});
   const pending=Promise.resolve().then(()=>api.guestStart(gameId,flags,{signal:ctrl.signal})).then(run=>{
     // Match the game's server ticket duration to this device's clock using
     // request time (never prolong it by network latency); the server remains authoritative.
     const mapped=run&&{...run,localExpiresAt:askedAt+ttlFor(gameId)};
     return start===ctrl&&!ctrl.signal.aborted&&readyRun(mapped,now(),gameId)?cleanRun(mapped):null;
   },()=>null);
   return Promise.race([pending,timeout]).finally(()=>{cancelDelay(wait);if(start===ctrl)start=null;});
 }
 const owns=(entry,which)=>candidate===entry&&job===which;
 async function send(api,entry,which){
   try{
     // Recheck on every attempt; never attach an old page/attempt to a newer cookie.
     const before=scope(await api.session());
     if(!owns(entry,which))return;
     if(!before||before.viewerScope!==which.session.viewerScope||before.claimProof!==which.session.claimProof){
       accountChanged();return;
     }
     const receipt=await api.claim({runId:entry.run.runId,key:entry.run.key,claimProof:which.session.claimProof,...entry.wire});
     if(!owns(entry,which))return;
     if(receipt?.accepted!==true||receipt.viewerScope!==which.session.viewerScope||!Number.isSafeInteger(receipt.score)||receipt.score<0)throw Error('unconfirmed');
     const after=scope(await api.session());
     if(!owns(entry,which))return;
     if(!after||after.viewerScope!==which.session.viewerScope||after.claimProof!==which.session.claimProof){accountChanged();return;}
     discard();confirmed(receipt);
   }catch(error){
     if(!owns(entry,which))return;
     if(retryable(error)&&which.attempt++===0&&deadline(entry.run)>now()){
       notice('暂未确认，正在重试同一局…');
       delay(()=>{if(owns(entry,which))void send(api,entry,which);},800);return;
     }
     job=null;
     if([400,404,410,413].includes(error?.status)){
       discard();notice(error.status===410?'本局保存时间已过，无法再上榜。':'本局无法验证，未计入排行榜。');
     }else if(expire())return;
     else{
       publish('ready');notice(error?.status===401||error?.status===403?'登录状态已变化。本局仍保留，请使用同一账号重试。':
         error?.status===409?'本局保存未确认，请核对榜单或用同一账号重试。':'暂未确认保存，本局仍保留，可重试。');
     }
   }
 }
 function startClaim(api,entry,session){
   if(entry!==candidate||job||expire())return false;
   const who=scope(session);
   if(!who){publish('ready');notice('暂时无法核实登录状态，本局仍保留。');return false;}
   if(entry.bound&&entry.bound!==who.name){publish('ready');notice('这局已尝试保存到另一个账号，请切回原账号。');return false;}
   entry.bound=who.name;write();
   const which={session:who,attempt:0};job=which;
   publish('sending');notice('正在验证并保存本局成绩…');void send(api,entry,which);return true;
 }
 async function request(api,openLogin,confirmAccount=()=>true){
   if(!candidate?.wire||intent||job||expire())return;
   const ticket={entry:candidate};intent=ticket;publish('checking');
   try{
     const session=await api.session();
     if(intent!==ticket||candidate!==ticket.entry||expire())return;
     if(session?.authenticated===true){
       intent=null;const who=scope(session);
       if(who&&(!ticket.entry.bound||ticket.entry.bound===who.name)&&!confirmAccount(who.name)){publish('ready');return;}
       startClaim(api,ticket.entry,session);return;
     }
     if(session?.authenticated!==false)throw Error();
     const opened=await openLogin(session=>{
       if(intent!==ticket||candidate!==ticket.entry)return;
       intent=null;startClaim(api,ticket.entry,session);
     },()=>{if(intent===ticket)cancelAuth();});
     if(opened===false&&intent===ticket){cancelAuth();notice('登录状态已变化，请再点一次保存。');}
   }catch{if(intent===ticket){cancelAuth();notice('暂时无法连接账号服务，本局仍保留，可重试。');}}
 }
 return Object.freeze({load,accept,request,cancelAuth,accountChanged,discard,expire,capStart,
   abortStart(){start?.abort();start=null;},state:()=>({phase,eligible:!!candidate})});
}

return Object.freeze({create,readyRun,makeRecord,prepareMemberSubmission,STORAGE_KEY,CODEC,MAX_BYTES,MAX_INFLATED});
});
