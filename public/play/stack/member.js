(()=>{
'use strict';
const $=id=>document.getElementById(id), base='/api/game/v1', queueKey='newplay.stack.pending.v1';
const tiers=new Map([[10,1],[20,2],[35,3],[50,4]]), validInt=(v,min=0)=>Number.isSafeInteger(v)&&v>=min, token=v=>typeof v==='string'&&v.length>0&&v.length<=320;
const board=$('stack-board'), save=$('stack-save'), stat=$('stack-online-stat'), settled=$('stack-settled'), pendingButton=$('stack-pending'), recovery=$('stack-recovery'), previous=$('stack-previous');
const wallet=$('stack-wallet'),walletValue=$('stack-wallet-value'),walletGain=$('stack-wallet-gain');
const walletSyncKey='newplay.stack.wallet-change.v1',coinFlights=new Map();
const coinMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let walletRead=0,walletPaint=0,coinFxEpoch=0,coinTimer=null,walletFocus=0,walletVerifying=false,confirmedWallet=null,personalRead=0;
let current=null, scope=null, identityEpoch=0, runEpoch=0, view=0, memberModal=false, boardFocus=null, claimIntent=null, milestoneTimer=0, activeSend=null, personal=null, readingIdentity=null, abandonedGuest=null;
// Only complete ticket-backed transcripts, kept in this tab's session storage.
const queueLimit=16, pendingById=new Map();
try{
 const raw=JSON.parse(sessionStorage.getItem(queueKey)),rows=Array.isArray(raw)?raw:[raw];
 for(const x of rows.slice(0,queueLimit))if(x&&token(x.runId)&&token(x.key)&&token(x.scope)&&validInt(x.score,1)&&
    Array.isArray(x.dropsUs)&&x.dropsUs.length===x.score+1&&x.dropsUs.length<=1025&&x.dropsUs.every(v=>validInt(v,1))&&
    validInt(x.expiresAt,1)&&x.expiresAt>Date.now())pendingById.set(x.runId,x);
}catch{/* May be unavailable in embedded browsers. */}
function items(){return [...pendingById.values()].filter(p=>p.expiresAt>Date.now());}
function prune(owner){
 let expired=false, changed=false;
 for(const [id,p] of pendingById)if(p.expiresAt<=Date.now()&&activeSend?.p.runId!==id){
  pendingById.delete(id);changed=true;expired||=p.scope===owner;
  if(current?.ticket?.runId===id){current.ticket=null;say('本局同步已过期，仅计入本机最佳。');action('');}
 }
 if(changed)persist();
 if(expired&&!stored(owner))recoveryStatus('待同步成绩已过期，仅计入本机最佳。');
}
function stored(owner=scope){return items().find(x=>x.scope===owner)||null;}
function persist(){try{const rows=items();if(rows.length)sessionStorage.setItem(queueKey,JSON.stringify(rows));else sessionStorage.removeItem(queueKey);}catch{/* Retry still works while the page stays open. */}}
function enqueue(p){if(pendingById.has(p.runId))return true;if(items().length>=queueLimit)return false;pendingById.set(p.runId,p);persist();return true;}
function remove(id){pendingById.delete(id);persist();}
async function api(path,data,signal){const ctl=new AbortController(),abort=()=>ctl.abort(),timer=setTimeout(abort,8500);
 if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 try{
 const r=await fetch(base+path,{method:data===undefined?'GET':'POST',redirect:'error',credentials:'include',cache:'no-store',headers:{Accept:'application/json',...(data===undefined?{}:{'Content-Type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)}),signal:ctl.signal});
 const json=await r.json();if(!r.ok)throw {status:r.status,code:json?.error};return json;
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}}

function paintWallet(){
 const pending=current?.previewTotal||0, visible=validInt(confirmedWallet)?confirmedWallet+pending:null;
 const shown=validInt(visible);
 walletValue.textContent=shown?String(visible):'—';
 wallet.setAttribute?.('aria-label',shown?'NewCoin 余额 '+visible+(pending?'（含本局 '+pending+' 待结算）':''):scope?'NewCoin · 余额待确认':'NewCoin · 未登录');
 wallet.title=shown?'NewCoin '+visible+(pending?' · 本局待结算 +'+pending:''):'';
}
function setWallet(value){confirmedWallet=validInt(value)?value:null;walletPaint++;paintWallet();}
function dropPreview(block=false,dropFx=true){
 if(current){if(block){current.previewBlocked=true;current.waiting.clear();}current.previewTotal=0;}
 if(dropFx)clearCoinFx();paintWallet();
}
function clearCoinFx(){
 coinFxEpoch++;clearTimeout(coinTimer);coinTimer=null;walletGain.hidden=true;wallet.classList?.remove('is-arriving');
 for(const [node,a] of coinFlights){a.cancel();node.remove();}coinFlights.clear();
 window.NewPlayStackGameEffects?.cancelCoinArrival?.();
}
function clearWallet(block=false){walletRead++;confirmedWallet=null;walletPaint++;dropPreview(block);}
async function refreshWallet(expected){
 if(!expected||scope!==expected||walletVerifying)return;
 const serial=++walletRead,epoch=identityEpoch;
 const relevant=()=>serial===walletRead&&epoch===identityEpoch&&scope===expected;
 try{const w=await api('/coins/balance');if(!relevant())return;
  if(w?.viewerScope!==expected||!validInt(w.balance)){clearWallet(!!current?.previewTotal);return;}
  if(!current?.previewTotal)setWallet(w.balance);
  flushMilestones();
 }catch{if(relevant())clearWallet(!!current?.previewTotal);}
}
function credit(r){
 const rows=r?.coins?.tiers;
 if(!Array.isArray(rows)||rows.length<1||rows.length>tiers.size||!validInt(r.coins.credited,1))return 0;
 const keys=new Set();let n=0;for(const row of rows){if(!row||tiers.get(row.height)!==row.amount||keys.has(row.height))return 0;keys.add(row.height);n+=row.amount;}
 return n===r.coins.credited?n:0;
}
function animateCredit(amount, expected, owner, point){
 if(!scope||scope!==expected||current!==owner||document.hidden||memberModal||board.open)return;
 clearCoinFx();const generation=coinFxEpoch,stage=$('stage');
 let arrived=false;
 function arrival(){
  if(arrived||generation!==coinFxEpoch||scope!==expected||current!==owner||document.hidden||memberModal||board.open)return;
  arrived=true;walletGain.textContent='+'+amount;walletGain.hidden=false;wallet.classList?.add('is-arriving');
  window.NewPlayStackGameEffects?.coinArrival?.();
  coinTimer=setTimeout(()=>{if(generation===coinFxEpoch)clearCoinFx();},900);coinTimer?.unref?.();
 }
 if(coinMotion?.matches||typeof wallet.animate!=='function'){arrival();return;}
 const s=stage.getBoundingClientRect(), b=wallet.querySelector?.('img')?.getBoundingClientRect?.()||wallet.getBoundingClientRect();
 const plans=window.NewPlayStackCoinFlight?.plan({point,stage:s,token:{x:b.left+b.width/2-s.left,y:b.top+b.height/2-s.top},amount});
 if(!plans?.length){arrival();return;}
 let pending=plans.length,failed=false;
 for(const {start,frames,duration,delay} of plans){
  const node=document.createElement('img');node.className='stack-coin-flight';node.src='/play/assets/newcoin.svg';node.alt='';node.setAttribute('aria-hidden','true');
  node.style.left=start[0]+'px';node.style.top=start[1]+'px';stage.append(node);
  let a;try{a=node.animate(frames,{duration,delay,easing:'linear',fill:'both'});}catch{
   node.remove();for(const [prior,anim] of coinFlights){anim.cancel();prior.remove();}coinFlights.clear();
   arrival();return;
  }
  coinFlights.set(node,a);
  const settled=ok=>{
   coinFlights.delete(node);node.remove();if(!ok)failed=true;
   if(--pending===0&&!failed)arrival();
  };
  a.finished.then(()=>settled(true),()=>settled(false));
 }
}

function say(text){settled.textContent=text;settled.hidden=!text;}
function action(text){save.hidden=!text;save.textContent=text||'';save.disabled=false;}
function recoveryStatus(message,retry=false){recovery.hidden=!message;recovery.textContent=message;pendingButton.hidden=!retry;previous.hidden=!message;previous.textContent=message;}
function setStat(value){stat.hidden=!value;stat.textContent=value||'';}
const MILESTONE_DEFER_MS=1800;
function clearMilestone(){clearTimeout(milestoneTimer);$('stack-milestone').hidden=true;}
function milestoneCopy(height){$('stack-milestone').textContent=height+' 层达成';}
function previewContext(r){
 const ticket=r?.ticket;
 return r&&!r.result&&!r.previewBlocked&&scope&&ticket?.mode==='member'&&ticket.rewardPolicy==='per-run-v1'&&ticket.viewerScope===scope&&
    ticket.expiresAt>Date.now()&&!walletVerifying&&!document.hidden&&!memberModal&&!board.open&&
    window.navigator?.onLine!==false&&!activeSend&&!stored();
}
function flushMilestones(){
 const r=current;
 if(!previewContext(r))return;
 let amount=0,point;
 for(const [height,hit] of r.waiting){
  if(Date.now()>hit.until){r.waiting.delete(height);continue;}
  if(!validInt(confirmedWallet)||!validInt(confirmedWallet+r.previewTotal+amount+hit.amount))continue;
  r.waiting.delete(height);amount+=hit.amount;point=hit.point;
 }
 if(!amount)return;
 r.previewTotal+=amount;paintWallet();
 try{animateCredit(amount,scope,r,point);}catch{clearCoinFx();}
}
function layer(height,dropInfo){
 const amount=tiers.get(height);if(!amount)return;
 const r=current;if(r?.seen.has(height))return;
 r?.seen.add(height);milestoneCopy(height);$('stack-milestone').hidden=false;
 clearTimeout(milestoneTimer);milestoneTimer=setTimeout(clearMilestone,1350);milestoneTimer?.unref?.();
 if(!previewContext(r)||!allowed(r.ticket,dropInfo?.dropsUs,true))return;
 r.waiting.set(height,{amount,point:dropInfo?.point,until:Date.now()+MILESTONE_DEFER_MS});
 flushMilestones();
}
function applyScope(next){if(scope===next)return;const old=scope;scope=next;identityEpoch++;clearWallet(!!old);if(next)void refreshWallet(next);if(old){clearMilestone();say('');action('');recoveryStatus('');}personal=null;setStat('');}
function readIdentity(){const epoch=identityEpoch;if(readingIdentity?.epoch===epoch)return readingIdentity.promise;const marker={epoch};
 marker.promise=api('/session').then(r=>{if(epoch!==identityEpoch)throw Error('identity_changed');const next=r?.authenticated===true&&token(r.user?.viewerScope)?r.user.viewerScope:null;applyScope(next);return next;}).finally(()=>{if(readingIdentity===marker)readingIdentity=null;});readingIdentity=marker;return marker.promise;}
async function refreshPersonal(expected){
 if(!expected)return;const epoch=identityEpoch,serial=++personalRead;
 const relevant=()=>serial===personalRead&&epoch===identityEpoch&&scope===expected;
 try{const p=await api('/stack/personal');if(!relevant())return;
  if(p?.viewerScope===expected&&personal?.viewerScope===expected&&validInt(personal.bestScore)&&(!validInt(p.bestScore)||p.bestScore<personal.bestScore))return;
  if(p?.viewerScope===expected&&p.bestScore===null&&p.bestRank===null){personal=p;setStat('');}
  else if(p?.viewerScope===expected&&validInt(p.bestScore)&&validInt(p.bestRank,1)){personal=p;setStat('线上 '+p.bestScore+' 层 · #'+p.bestRank);}
  else{personal=null;setStat('');}
 }catch{if(relevant()){personal=null;setStat('');}}
}
function allowed(ticket,drops,prefix=false){
 const l=ticket?.limits;return Array.isArray(drops)&&drops.length>=(prefix?1:2)&&l&&validInt(l.maxDrops,2)&&validInt(l.maxDropUs,1)&&validInt(l.maxElapsedUs,1)&&
  drops.length+(prefix?1:0)<=l.maxDrops&&drops.every(x=>validInt(x,1)&&x<=l.maxDropUs)&&drops.reduce((x,y)=>x+y,0)+(prefix?1:0)<=l.maxElapsedUs;
}
function disposable(ticket){return ticket?.mode==='guest'&&ticket.expiresAt>Date.now()&&activeSend?.p.runId!==ticket.runId&&!items().some(p=>p.runId===ticket.runId);}
const ONLINE_START_MS=1600;
function begin(){
 clearMilestone();dropPreview();current?.cancelStart?.();if(disposable(current?.ticket))abandonedGuest=current.ticket;
 const id=++runEpoch,state={id,ticket:null,result:null,startState:'pending',seen:new Set(),waiting:new Map(),previewTotal:0,previewBlocked:false};
 current=state;say('');action('');claimIntent=null;$('stack-run-mode').hidden=true;
 const cancel=new AbortController();
 const pending=()=>current===state&&state.startState==='pending';
 let finishWait;
 const deadline=new Promise(resolve=>{finishWait=resolve;});
 state.cancelStart=()=>{
  if(state.startState!=='pending')return;
  state.startState='offline';cancel.abort();finishWait();
 };
 const timer=setTimeout(state.cancelStart,ONLINE_START_MS);
 const request=(async()=>{try{
   const owner=await readIdentity();if(!pending())return;
   const epoch=identityEpoch;
   if(owner){if(!personal)void refreshPersonal(owner);if(!validInt(confirmedWallet))void refreshWallet(owner);}
   const prior=disposable(abandonedGuest)?abandonedGuest:null;
   const r=await api('/stack/start',{viewerScope:owner,...(prior?{abandon:{runId:prior.runId,key:prior.key}}:{})},cancel.signal);
   if(!pending()||epoch!==identityEpoch||scope!==owner)return;
   if(!token(r?.runId)||!token(r?.key)||!validInt(r.expiresAt,1)||r.expiresAt<=Date.now()||
      r.viewerScope!==owner||r.mode!==(owner?'member':'guest'))return;
   if(abandonedGuest===prior)abandonedGuest=null;
   state.ticket=r;state.startState='ready';
 }catch{}})();
 state.ready=Promise.race([request,deadline]).finally(()=>{
  clearTimeout(timer);state.cancelStart=null;
  if(state.startState==='pending')state.startState='offline';
  cancel.abort();
  if(current===state&&!state.ticket){
   const mode=$('stack-run-mode');mode.textContent='仅本机 · 不上榜';mode.hidden=false;
  }
 });
 return state.ready;
}
function rememberBest(r,s){
 if(!validInt(r.bestScore)||!validInt(r.bestRank,1))return;
 if(personal?.viewerScope===s&&validInt(personal.bestScore)&&personal.bestScore>r.bestScore)return;
 personalRead++;personal={bestScore:r.bestScore,bestRank:r.bestRank,viewerScope:s};setStat('线上 '+r.bestScore+' 层 · #'+r.bestRank);
}
function renderReceipt(r,s){const words=[];const p=r.progress;
 if(r.improved===true&&validInt(r.bestScore)&&validInt(r.bestRank,1)){
  if(validInt(p?.previousRank,1)&&validInt(p?.newRank,1)&&p.newRank<p.previousRank){words.push('排名上升 '+(p.previousRank-p.newRank)+' 位，现第 '+r.bestRank+' 名');if(validInt(p.previousBest)&&r.bestScore>p.previousBest)words.push('个人纪录提高 '+(r.bestScore-p.previousBest)+' 层');}
  else if(p?.previousBest===null)words.push('首次上榜 · 第 '+r.bestRank+' 名');
  else words.push('新个人纪录'+(validInt(p?.previousBest)&&r.bestScore>p.previousBest?' · 提高 '+(r.bestScore-p.previousBest)+' 层':''));
 }else words.push('成绩已保存');
 const earned=credit(r);if(earned)words.push('里程碑已到账 · +'+earned+' NewCoin');
 say(words.join('\n'));action('');
}
function asPending(ticket,result,s){return {runId:ticket.runId,key:ticket.key,dropsUs:[...result.dropsUs],score:result.score,scope:s,expiresAt:ticket.expiresAt};}
async function submit(p){if(activeSend||!p||p.scope!==scope||p.expiresAt<=Date.now())return false;
 const epoch=identityEpoch,visible=()=>current?.ticket?.runId===p.runId;
 if(visible()){say('本局成绩正在确认…');action('');}
 const marker={p,epoch,walletPaint,walletFocus};activeSend=marker;
 try{
  const r=await api('/stack/submit',{runId:p.runId,key:p.key,dropsUs:p.dropsUs,viewerScope:p.scope});
  if(identityEpoch!==epoch||scope!==p.scope)return false;
  if(r?.accepted!==true||r.gameId!=='stack'||r.viewerScope!==p.scope||r.score!==p.score)throw Error('invalid_receipt');
  const currentWallet=marker.walletFocus===walletFocus&&!walletVerifying;
  if(visible())dropPreview(false,current.previewTotal>0&&current.previewTotal!==credit(r));
  rememberBest(r,p.scope);
  if(currentWallet){
   walletRead++;if(walletPaint===marker.walletPaint&&validInt(r.coins?.balance))setWallet(r.coins.balance);
   void refreshWallet(p.scope);
  }
  try{window.localStorage?.setItem(walletSyncKey,Date.now()+':'+Math.random());}catch{}
  remove(p.runId);
  if(board.open)void list();
  if(visible()){current.ticket=null;renderReceipt(r,p.scope);}
  else recoveryStatus('上局成绩已保存。');
  return true;
 }catch(e){if(identityEpoch!==epoch||scope!==p.scope)return false;
   if(visible())dropPreview(true);
   void refreshWallet(p.scope);
   const detached=[400,403,404,410,422].includes(e?.status)||(e?.status===409&&['run_already_finalized','rule_version_unsupported'].includes(e?.code));
   if(detached){remove(p.runId);if(visible()){current.ticket=null;say('本局无法提交，仅计入本机最佳。');action('');}else recoveryStatus('上局无法提交，仅计入本机最佳。');}
   else if(visible()){say('本局成绩尚未同步。');action('重试保存');}
   else recoveryStatus('上局成绩尚未同步。',true);
   return detached;
 }finally{if(activeSend===marker)activeSend=null;}
}
let pumping=false, retryRequested=false;
async function drain(retry=false){
 if(retry)retryRequested=true;
 if(pumping||!scope||document.hidden||window.navigator?.onLine===false)return;
 pumping=true;prune(scope);
 const attempted=new Set(),owner=scope,epoch=identityEpoch;
 try{
  for(;;){
   if(document.hidden||window.navigator?.onLine===false||scope!==owner||identityEpoch!==epoch)break;
   prune(owner);
   if(retryRequested){retryRequested=false;attempted.clear();}
   const p=items().find(x=>x.scope===owner&&!attempted.has(x.runId));if(!p)break;
   attempted.add(p.runId);
   // Each queued round gets one try per drain, even if another round's response was lost.
   await submit(p);
  }
 }finally{
  pumping=false;
  if(scope===owner&&stored(owner)){recoveryStatus('有比赛成绩尚未同步。',true);
   if(current?.result&&current?.ticket&&pendingById.has(current.ticket.runId))action('重试保存');
  }
  if(retryRequested||scope!==owner||identityEpoch!==epoch){if(!document.hidden&&window.navigator?.onLine!==false&&scope)void drain();}
 }
}
function queueResult(ticket,result,s){
 const p=asPending(ticket,result,s);
 if(!enqueue(p)){say('暂不能同步，请先确认待保存的成绩。');action('重试保存');return;}
 if(pumping||document.hidden||window.navigator?.onLine===false){
  say('本局成绩待同步。');action('重试保存');
 }
 return drain();
}
async function finish(result){const run=current;if(!run)return;run.result=result;run.waiting.clear();clearMilestone();
 if(result.score<1){dropPreview();say('');return;}
 if(run.startState==='pending')say('正在确认本局…');await run.ready;
 if(current!==run)return;const ticket=run.ticket;
 if(!ticket||ticket.expiresAt<=Date.now()||!allowed(ticket,result.dropsUs)){dropPreview(true);say('本局仅计入本机最佳，不计入榜单。');action('');return;}
 if(ticket.mode==='guest'){say('登录可保存本局成绩和符合条件的里程碑。');action('登录保存本局');return;}
 if(ticket.viewerScope!==scope){dropPreview(true);say('账号已切换，本局只保存在本机。');action('');return;}
 await queueResult(ticket,result,ticket.viewerScope);
}
async function retryPending(){
 try{
  const s=await readIdentity();if(!s){window.NewPlayAccount?.open();return;}
  await drain(true);
  const r=current;
  if(r?.ticket?.mode==='member'&&r.ticket.viewerScope===s&&r.result&&allowed(r.ticket,r.result.dropsUs)&&
    r.ticket.expiresAt>Date.now()&&!pendingById.has(r.ticket.runId)&&save.textContent==='重试保存')await queueResult(r.ticket,r.result,s);
 }catch{recoveryStatus('暂时无法确认待保存成绩。',true);}
}
async function saveClick(){
 if(save.textContent==='重试保存'){await retryPending();return;}
 const run=current;
 if(!run?.result||run.ticket?.mode!=='guest'||!allowed(run.ticket,run.result.dropsUs))return;
 claimIntent={run,at:Date.now()};save.disabled=true;
 try{
  const member=await readIdentity();if(claimIntent?.run!==run||current!==run)return;
  if(member){claimIntent=null;await queueResult(run.ticket,run.result,member);return;}
  window.NewPlayAccount?.open();
 }catch{claimIntent=null;say('暂时无法确认登录状态。');action('登录保存本局');}
 finally{save.disabled=false;}
}
document.addEventListener('newplay:account-open',()=>{memberModal=true;current?.waiting.clear();clearCoinFx();});
document.addEventListener('newplay:account-close',()=>{memberModal=false;if(claimIntent){claimIntent=null;save.disabled=false;}});
document.addEventListener('newplay:account-ready',()=>{
 // Capture explicit intent synchronously before the account component closes.
 const intent=claimIntent;claimIntent=null;identityEpoch++;walletFocus++;walletVerifying=false;clearWallet(true);
 void (async()=>{try{
  const s=await readIdentity();if(!s)return;void refreshPersonal(s);void refreshWallet(s);
  if(intent?.run===current&&intent.at>Date.now()-600000&&intent.run.ticket?.expiresAt>Date.now()){
    await queueResult(intent.run.ticket,intent.run.result,s);
  }else void drain(true);
 }catch{if(intent?.run===current){say('登录后尚未确认本局；可再点保存。');action('登录保存本局');}}})();
});
for(const e of ['newplay:account-cleared','newplay:account-deleted'])document.addEventListener(e,()=>{identityEpoch++;walletFocus++;walletVerifying=false;applyScope(null);clearWallet();claimIntent=null;say('');action('');recoveryStatus('');if(e.endsWith('deleted')){pendingById.clear();persist();}});
async function list(){const n=++view,status=$('stack-board-status'),list=$('stack-board-list');status.textContent='正在读取排行榜…';try{
 const r=await api('/stack/list');if(n!==view||!board.open)return;
 if(r?.gameId!=='stack'||!Array.isArray(r.rows))throw Error('invalid_list');
 const rows=r.rows.slice(0,100).filter(x=>typeof x?.nickname==='string'&&x.nickname.length<=160&&validInt(x.score));
 list.replaceChildren();rows.forEach((x,i)=>{const row=document.createElement('li'),pos=document.createElement('b'),name=document.createElement('span'),score=document.createElement('strong');pos.textContent=String(validInt(x.rank,1)?x.rank:i+1);name.textContent=x.nickname;score.textContent=x.score+' 层';row.append(pos,name,score);list.append(row);});
 status.textContent=rows.length?'按最高叠塔层数排序':'暂无榜上成绩。';
 }catch{if(n===view&&board.open)status.textContent='排行榜暂不可用，请刷新重试。';}}
document.querySelectorAll('[data-stack-board-open]').forEach(b=>b.addEventListener('click',()=>{if(board.open)return;boardFocus=b;current?.waiting.clear();clearCoinFx();board.showModal();void list();}));
$('stack-board-refresh').addEventListener('click',list);$('stack-board-close').addEventListener('click',()=>board.close());
board.addEventListener('close',()=>{view++;boardFocus?.focus({preventScroll:true});});
save.addEventListener('click',saveClick);
pendingButton.addEventListener('click',retryPending);
function verifyWallet(){
 if(walletVerifying||document.hidden)return;
 const ticket=++walletFocus;walletVerifying=true;current?.waiting.clear();clearWallet(!!current?.previewTotal);personalRead++;
 void readIdentity().then(s=>{if(ticket!==walletFocus)return;walletVerifying=false;if(s){void refreshPersonal(s);void refreshWallet(s);void drain(true);}}).catch(()=>{if(ticket===walletFocus)walletVerifying=false;});
}
window.addEventListener('focus',verifyWallet);
window.addEventListener('pagehide',clearCoinFx);
window.addEventListener('resize',()=>{if(coinFlights.size)clearCoinFx();});
coinMotion?.addEventListener?.('change',()=>{if(coinFlights.size)clearCoinFx();});
window.addEventListener('offline',()=>{dropPreview(true);});
window.addEventListener('online',verifyWallet);
window.addEventListener('storage',e=>{if(e.key===walletSyncKey){walletFocus++;walletVerifying=false;personalRead++;personal=null;clearWallet(true);verifyWallet();}});

window.addEventListener('pageshow',e=>{if(e.persisted)verifyWallet();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){current?.waiting.clear();clearCoinFx();}else verifyWallet();});
window.NewPlayStackMember=Object.freeze({begin,finish,layer,blocked:()=>board.open||memberModal});setWallet(null);
if(new URLSearchParams(globalThis.location?.search || "").get('leaderboard')==='1')document.querySelector('.top [data-stack-board-open]')?.click();
void (async()=>{try{const s=await readIdentity();if(!s)return;void refreshPersonal(s);await drain(true);}catch{}})();
})();
