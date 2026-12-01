(()=>{'use strict';
const gameId=document.querySelector('#jump-canvas')?'jump':'2048',game=()=>gameId==='jump'?window.NewPlayOriginalJump:window.NewPlayOriginal2048;
let api=null,run=null,result=null,busy=false,submitted=false,autoStarted=false,accountChanged=false,activeBoardRead=null,boardReturn=null,accountEpoch=0,lastBoardRows=null;
document.body.classList.add('np-unified-game');const end=()=>document.querySelector(gameId==='jump'?'#result-overlay':'#end-dialog');
const slot=gameId==='jump'?end().querySelector('.result-card'):end();const anchor=gameId==='jump'?slot.querySelector('.personal-actions'):slot.querySelector('.dialog-actions');anchor.classList.add('np-result-actions');const trophy=document.createElement('button');trophy.type='button';trophy.className='np-board-trophy';trophy.dataset.boardOpen='';trophy.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v5a5 5 0 0 1-10 0V3Zm0 2H4v3a4 4 0 0 0 4 4m9-7h3v3a4 4 0 0 1-4 4m-4 1v5m-4 3h8m-6-3h4v3"/></svg>排行榜';const replay=slot.querySelector(gameId==='jump'?'#restart-button':'#end-new'),resultActions=document.createElement('div');resultActions.className='np-result-pair';
const progressBar=document.createElement('span');progressBar.className='np-rank-track';progressBar.setAttribute('aria-hidden','true');trophy.append(progressBar);
resultActions.append(trophy,replay);anchor.prepend(resultActions);if(gameId==='jump')slot.append(slot.querySelector('#share-open'));
const settleReadout=document.createElement('span');settleReadout.className='np-board-live';settleReadout.setAttribute('role','status');settleReadout.setAttribute('aria-atomic','true');anchor.append(settleReadout);const resultStatus=document.createElement('p');resultStatus.className='np-jump-progress';slot.querySelector(gameId==='jump'?'.result-caption':'.end-score').after(resultStatus);resultStatus.dataset.resultStatus='';resultStatus.classList.add('np-result-status');resultStatus.setAttribute('role','status');resultStatus.setAttribute('aria-live','polite');
const board=document.createElement('dialog');board.className='np-account np-leaderboard'+' np-jump-leaderboard';board.setAttribute('aria-labelledby','np-board-title');if(gameId==='jump')board.classList.add('np-best-combo-board');board.innerHTML='<header><h2 id="np-board-title">'+(gameId==='jump'?'「跳一跳」排行榜':'「2048」排行榜')+'</h2><button class="np-account-close" type="button" aria-label="关闭排行榜">×</button></header><p data-board-status></p><span class="np-board-live" role="status" aria-atomic="true" data-board-readout></span><ol tabindex="0" aria-label="排行榜列表"></ol><button class="np-account-retry" type="button" data-board-refresh>刷新排行榜</button>';document.body.append(board);{const refresh=board.querySelector('[data-board-refresh]');refresh.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.2 8A8 8 0 1 0 20 14M19.2 3v5h-5"/></svg>';const close=board.querySelector('.np-account-close');close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';close.classList.add('np-board-icon');refresh.classList.add('np-board-icon');refresh.setAttribute('aria-label','刷新排行榜');refresh.title='刷新排行榜';board.querySelector('header').insertBefore(refresh,board.querySelector('.np-account-close'));}
const $=s=>slot.querySelector(s),status=t=>{resultStatus.replaceChildren();resultStatus.textContent=t;resultStatus.hidden=!t;};
// Guest tickets are isolated by game; 2048 is enabled only by the live rewards policy.
let guest=null,guestSave=null,guestStorage=null,restoring=false,localGuestFallback=false,beginEpoch=0,restoring2048=false;
const puzzle=gameId==='2048';
const coinUI=()=>puzzle?window.NewPlay2048Coins:window.NewPlayGameCoins;
const activeKey='newplay.2048.guest-active.v1',rewardPolicy='2048-milestones-v1';
const ticketOK=r=>window.NewPlayJumpGuest?.readyRun(r,Date.now(),gameId)===true;
const currentRewardRun=()=>run?.rewardPolicy===rewardPolicy;
function rememberGuest2048(progress=null){
 if(!puzzle||restoring2048)return;
 try{
   if(!run?.guest||!currentRewardRun()||!ticketOK(run)||!progress||!Array.isArray(progress.directions)||progress.directions.length>20000){
     guestStorage?.removeItem(activeKey);return;
   }
   guestStorage?.setItem(activeKey,JSON.stringify({run,directions:progress.directions,ended:progress.ended===true}));
 }catch{}
}
if(window.NewPlayJumpGuest){
 try{guestStorage=window.sessionStorage;}catch{}
 guestSave=puzzle?anchor.querySelector('[data-guest-save]'):null;
 const insertGuestSave=!guestSave;guestSave ||=document.createElement('button');guestSave.type='button';guestSave.dataset.guestSave='';guestSave.hidden=true;
 guestSave.textContent=puzzle?'登录领取本局奖励':'登录 / 注册，保存本局成绩';if(insertGuestSave)anchor.prepend(guestSave);
 guest=window.NewPlayJumpGuest.create({storage:guestStorage,gameId,notice:status,update({eligible,phase}){
   guestSave.hidden=!eligible;guestSave.disabled=restoring||busy||['checking','sending','packing'].includes(phase);
   guestSave.textContent=phase==='sending'?'正在保存本局成绩…':phase==='packing'?'正在准备本局记录…':puzzle?(coinUI()?.total()>0?'登录领取本局奖励':'登录 / 注册，保存本局成绩'):'登录 / 注册，保存本局成绩';
 },confirmed(receipt){
   submitted=true;
   if(puzzle){
     if(receipt.coins)void coinUI()?.confirm(receipt.coins,receipt.viewerScope);
     const earned=receipt.coins?.earned??receipt.coins?.credited;
     status(earned>0?'本局已领取 '+earned+' 枚 NewCoin':receipt.improved?'本局已保存 · 个人新纪录':'本局已保存');
   }else status(receipt.improved?'本局已保存 · 个人新纪录 '+receipt.score+' 分':'本局已保存 · 排行榜保留个人最高分');
   void window.NewPlayRecords?.refresh();
 }});
 guestSave.addEventListener('click',()=>{if(api?.claim)void guest.request(api,(onAuth,onClose)=>window.NewPlayAccount?.openClaim?.(onAuth,onClose)??false,name=>window.confirm((puzzle?'将本局记录保存到 ':'将本局成绩保存到 ')+name+'？'));});
}
async function restoreGuest(){
 if(!guest||!api?.claim)return false;
 restoring=true;
 try{
   const pending=await guest.load();
   if(puzzle){
     restoring2048=true;
     let active=null;
     if(!pending){try{const raw=guestStorage?.getItem(activeKey);if(raw&&raw.length<=200800)active=JSON.parse(raw);}catch{}}
     const saved=pending?{run:pending.run,directions:pending.actions,ended:true}:active;
     if(!saved||!ticketOK(saved.run)||!Array.isArray(saved.directions)||saved.directions.length>20000||typeof saved.ended!=='boolean')return false;
     run=saved.run;
     game().restoreReplay(run.seed,saved.directions,{ended:saved.ended});
     coinUI()?.setClaimable(true);
     if(saved.ended){
       if(!guest.accept(run,saved.directions,pending?.bound,pending?.wire))throw Error('invalid_round');
       guestStorage?.removeItem(activeKey);
       displayResult();
     }
     return true;
   }
   if(!pending||!await game().whenReady()||!ticketOK(pending.run))return false;
   const score=game().restoreEnded(pending.run.seed,pending.actions,pending.run.flags);
   run=pending.run;result={score,actions:pending.actions};submitted=false;
   if(!guest.accept(run,pending.actions,pending.bound,pending.wire)){guest.discard();return false;}
   status('');return true;
 }catch{
   guest.discard();
   if(puzzle){run=null;result=null;coinUI()?.setClaimable(false);game().leave();try{guestStorage?.removeItem(activeKey);}catch{}}
   return false;
 }finally{restoring=false;restoring2048=false;controls();}
}
if(puzzle)document.addEventListener('newplay:2048-run-change',e=>{if(run?.guest)rememberGuest2048(e.detail);});


// Presentation only: scoped to this game's public visible rows. No viewer data is retained.
const boardButtons=[...document.querySelectorAll('[data-board-open]')];
const reducedSpark=window.matchMedia('(prefers-reduced-motion: reduce)');
const WATCH_MS=90000, QUIET_MS=2600, SPARK_MS=560;
let publicKey=null,reading=null,readEpoch=0,lastReadAt=-Infinity,lastInput=-Infinity;
let watchTimer=null,shineTimer=null,queuedTimer=null,queuedSpark=false,unread=false,visiblePoll=true;
const heldPointers=new Set();
const clock=()=>performance.now();
const visible=()=>!document.hidden&&visiblePoll;
function publicKeyOf(rows){
 if(!Array.isArray(rows)||rows.length>100||rows.some(row=>!row||typeof row.nickname!=='string'||!row.nickname.length||row.nickname.length>160||!Number.isSafeInteger(row.score)||row.score<0))return null;
 return JSON.stringify(rows.map(row=>[row.nickname,row.score]));
}
function paintUnread(){for(const b of boardButtons)b.toggleAttribute('data-rank-unread',unread);}
function clearShine(){clearTimeout(shineTimer);shineTimer=null;for(const b of boardButtons)b.removeAttribute('data-rank-spark');}
function markRead(){unread=false;queuedSpark=false;clearTimeout(queuedTimer);queuedTimer=null;paintUnread();clearShine();}
function quiet(){return heldPointers.size>0||clock()-lastInput<QUIET_MS||!!document.querySelector('.game-shell[data-charging="true"]');}
function canPoll(){return visible()&&document.hasFocus()&&!board.open&&!document.querySelector('dialog[open]')&&!busy&&!quiet();}
function canNudge(){const modal=document.querySelector('dialog[open]');return visible()&&document.hasFocus()&&!board.open&&(!modal||modal===end())&&!busy&&!quiet();}
function scheduleSpark(){
 if(queuedTimer!==null||!queuedSpark||!visible()||!document.hasFocus())return;
 queuedTimer=setTimeout(()=>{queuedTimer=null;flushSpark();},Math.max(1250,QUIET_MS-(clock()-lastInput)));
}
function flushSpark(){
 if(!queuedSpark)return;
 if(!canNudge()){scheduleSpark();return;}
 queuedSpark=false;unread=true;paintUnread();if(reducedSpark.matches||shineTimer!==null)return;
 for(const b of boardButtons){
   // Don't animate a hidden result icon; its static dot is still correct when shown.
   if(b.getClientRects().length)b.setAttribute('data-rank-spark','');
 }
 shineTimer=setTimeout(clearShine,SPARK_MS);
}
function observeBoard(rows){
 const next=publicKeyOf(rows);
 if(next===null)return;
 const changed=publicKey!==null&&publicKey!==next;publicKey=next;
 if(!changed)return;
 if(board.open){markRead();return;}
 queuedSpark=true;flushSpark();
}
function readBoard(source){
 const epoch=readEpoch,person=accountEpoch;
 if(reading?.epoch===epoch&&reading?.person===person)return reading.promise;
 lastReadAt=clock();
 const ticket={epoch,person,promise:null};
 // Keep the original response for the board UI and existing global-best logic.
 ticket.promise=Promise.resolve().then(()=>source.list(gameId)).then(data=>{
   if(visible()&&epoch===readEpoch&&person===accountEpoch)observeBoard(data?.rows);
   return data;
 }).finally(()=>{if(reading===ticket)reading=null;});
 reading=ticket;
 return ticket.promise;
}
function scheduleWatch(delay=WATCH_MS){clearTimeout(watchTimer);watchTimer=null;if(visible()&&api)watchTimer=setTimeout(watch,delay);}
function watch(){
 watchTimer=null;if(!visible()||!api)return;flushSpark();
 if(!canPoll()){scheduleWatch(8000);return;}
 const remaining=WATCH_MS-(clock()-lastReadAt);
 if(remaining>0){scheduleWatch(remaining);return;}
 void api.list(gameId).catch(()=>{});scheduleWatch();
}
function noteInput(e){
 if(!e.isTrusted)return;
 lastInput=clock();
 if(e.type==='pointerdown')heldPointers.add(e.pointerId);
 else if(e.type==='pointerup'||e.type==='pointercancel'||e.type==='lostpointercapture')heldPointers.delete(e.pointerId);
}
for(const kind of ['pointerdown','pointerup','pointercancel','lostpointercapture','keydown'])document.addEventListener(kind,noteInput,{capture:true,passive:true});
window.addEventListener('blur',()=>{heldPointers.clear();clearTimeout(queuedTimer);queuedTimer=null;});
window.addEventListener('focus',flushSpark);
function stopWatch(){readEpoch++;reading=null;heldPointers.clear();queuedSpark=false;clearTimeout(queuedTimer);queuedTimer=null;clearTimeout(watchTimer);watchTimer=null;clearShine();}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWatch();else{flushSpark();scheduleWatch();}});
window.addEventListener('pagehide',()=>{visiblePoll=false;stopWatch();});
window.addEventListener('pageshow',()=>{visiblePoll=true;flushSpark();scheduleWatch();});
function showProgress(p){const info=window.NewPlayGameProgress?.report(p,{runId:run?.runId,score:result?.score,english:document.documentElement.lang.startsWith('en')});if(!info){status('');return;}const title=document.createElement('strong'),fact=document.createElement('span');title.textContent=info.title;fact.textContent=info.fact;resultStatus.replaceChildren(title,...(info.fact?[fact]:[]));resultStatus.hidden=false;}
let settlement=null;
const resultLocked=()=>!!settlement&&['pending','retry'].includes(trophy.dataset.rankSettlement);
function retainResult(){
 if(!resultLocked())return false;
 if(gameId==='2048'&&!end().open)end().showModal();
 else if(gameId==='jump')end().hidden=false;
 settleReadout.textContent=trophy.dataset.rankSettlement==='retry'?'请先点排行榜重试本局成绩。':'本局成绩仍在确认，请稍等。';
 return true;
}
// 2048's existing replay handler closes the dialog before calling begin.
// Guard in the capture phase so that handler never hides the only retry control.
replay.addEventListener('click',e=>{
 if(retainResult()){e.preventDefault();e.stopImmediatePropagation();}
},true);
function setSettlement(phase,message=''){
 trophy.dataset.rankSettlement=phase;
 const label=phase==='pending'?'排行榜，正在更新':phase==='retry'?'排行榜更新未确认，重试': '排行榜';
 trophy.setAttribute('aria-label',label);
 trophy.title=phase==='retry'?(message||label):label;
 if(phase==='pending')trophy.setAttribute('aria-disabled','true');else trophy.removeAttribute('aria-disabled');
 if(phase==='pending'||phase==='retry'){
   replay.setAttribute('aria-disabled','true');
   replay.title=phase==='retry'?'请先点排行榜重试本局成绩':'本局成绩正在确认';
 }else{
   replay.removeAttribute('aria-disabled');replay.removeAttribute('title');
 }
 settleReadout.textContent=message;
}
function controls(){for(const b of slot.querySelectorAll('button'))if(b!==trophy&&b!==guestSave)b.disabled=busy&&b.id!=='end-close';if(guestSave)guestSave.disabled=busy||restoring||['checking','sending','packing'].includes(guest.state().phase);if(gameId==='2048'){document.querySelector('#end-new').hidden=false;document.querySelector('#end-undo').hidden=true;}else document.querySelector('#restart-button').hidden=false;}
function closeEnd(){if(gameId==='2048'){if(end().open)end().close();}else end().hidden=true;}
function displayResult(){
 if(run&&!run.guest&&(!puzzle||currentRewardRun()))coinUI()?.pending();const snapshot=game().snapshot();if(run)result ||=game().finish();
 if(gameId==='2048'){document.querySelector('#end-score').textContent=snapshot.score.toLocaleString('en-US');if(run)document.querySelector('#end-title').textContent='这一局，值得留下。';if(!end().open)end().showModal();}
 if(!autoStarted&&!submitted)status('');
 if(run?.guest){
   if(!guest?.state().eligible&&!submitted&&!guest?.accept(run,puzzle?result?.directions:result?.actions))
     status(puzzle?'本局保存凭证已失效，奖励无法入账。':'本局的保存凭证已失效或记录过长，无法上榜。');
   if(puzzle)rememberGuest2048(null);
 }else if(localGuestFallback)status('本局未建立可验证记录，不能上榜。');
 controls();
 if(run&&!run.guest&&!autoStarted){
   autoStarted=true;
   settlement={runId:run.runId,epoch:accountEpoch,inFlight:false,timer:null,settled:false,prepared:false,
     payload:{runId:run.runId,key:run.key,...(gameId==='2048'?{directions:result.directions}:{actions:result.actions})}};
   setSettlement('pending','正在更新排行榜。');
   void submit(settlement);
 }
}
async function begin(initial=false){
 if(busy||!api||restoring||retainResult())return;
 if(guest?.state().eligible&&!guest.expire()){
   if(guest.state().phase==='sending'||guest.state().phase==='checking'||guest.state().phase==='packing'){status('正在处理这局成绩，请稍等。');return;}
   else if(!window.confirm('这局成绩还未保存。开始下一局后，这局将不能再上榜。确定继续？'))return;
 }
 busy=true;controls();const epoch=accountEpoch,beginTicket=++beginEpoch;
 try{
   let session={authenticated:false},unavailable=false;
   try{session=await api.session();}catch{unavailable=true;}
   if(beginTicket!==beginEpoch||epoch!==accountEpoch)return;
   if(initial&&puzzle&&game().snapshot().moves>0)return; // leave an existing local board playable
   const rewardEnabled=puzzle&&session.rewards2048===true;
   if(initial&&!session.authenticated&&!rewardEnabled)return;
   const flags=gameId==='jump'?game().snapshot().flags:undefined;
   let data=null;if(session.authenticated){data=await api.start(gameId,flags,rewardEnabled?rewardPolicy:undefined);if(!Number.isInteger(data.seed)||!data.runId||!data.key)throw Error();}
   else if(guest&&api.guestStart&&!unavailable&&(!puzzle||rewardEnabled)){data=await guest.capStart(api,flags);}
   if(beginTicket!==beginEpoch||epoch!==accountEpoch)return;
   if(game().snapshot().ranked)game().leave();closeEnd();run=data;result=null;submitted=false;autoStarted=false;accountChanged=false;settlement=null;
   localGuestFallback=!!guest&&!data&&(!puzzle||rewardEnabled);
   setSettlement('ready');status(unavailable?'联机暂不可用，本局不更新榜单。':'');
   if(data){if(gameId==='jump')game().enter(data.seed,true,data.guest===true,data.flags||flags);else game().enter(data.seed,true);}else if(gameId==='jump')game().enter(crypto.getRandomValues(new Uint32Array(1))[0],false);else if(!initial)game().resetLocal();
   if(puzzle)coinUI()?.setClaimable(currentRewardRun());
   guest?.discard(); // only after the player confirmed and the next run actually started
   if(puzzle)rememberGuest2048(run?.guest?{directions:[],ended:false}:null);
   if(localGuestFallback){const hint=document.querySelector('#stage-hint');if(hint)hint.textContent='离线试玩 · 本局不计入排行榜';}

 }catch{
   if(epoch!==accountEpoch)return;
   status('联机暂不可用，请稍后重试。');
   const hint=document.querySelector(gameId==='jump'?'#stage-hint':'#hint');if(hint)hint.textContent='暂时无法开始，请重试。';
 }finally{if(beginTicket===beginEpoch){busy=false;controls();}}
}
const currentJob=job=>settlement===job&&run?.runId===job.runId&&!accountChanged&&job.epoch===accountEpoch;
function definitiveRankFailure(e){
 const code=e?.status;
 // Worker errors carry status and body.error; 408/425/429 can be retried.
 // Transport and 5xx failures can also mean a valid commit whose reply was lost.
 if(!Number.isInteger(code)||code<400||code>=500||[408,425,429].includes(code))return '';
 if(code===401)return '登录已失效，本局未能确认上榜。';
 if(code===409)return e.code==='run_already_finalized'?'本局已结算，当前提交未确认。请查看排行榜。':'提交未能确认，请查看排行榜。';
 if(code===410)return '本局提交已过期，无法上榜。';
 if(code===413)return '本局记录过长，无法上榜。';
 if(code===400)return '本局记录未通过验证，无法上榜。';
 return '本局未能确认上榜。';
}
async function submit(job,attempt=0){
 if(!job||!currentJob(job)||job.inFlight||job.settled)return;
 job.inFlight=true;job.timer=null;
 status('');setSettlement('pending','正在更新排行榜。');
 try{
   const prepare=gameId==='jump'&&window.NewPlayJumpGuest?.prepareMemberSubmission;
   if(!job.prepared&&prepare){
     const prepared=await prepare(run,job.payload);
     if(!currentJob(job))return; // packing is async; never submit after sign-out/account switch
     job.payload=prepared;job.prepared=true;
   }
   let r;
   try{r=await api.submit(job.payload);}catch(e){
     // Covers a stricter upstream byte limit as well. Never repeatedly send rejected unpacked/packed bodies.
     if(e?.status!==413||!prepare||job.payload.trace||!currentJob(job))throw e;
     const packed=await prepare(run,job.payload,true).catch(()=>null);
     if(!currentJob(job))return;
     if(!packed?.trace)throw e;
     job.payload=packed;
     r=await api.submit(job.payload);
   }
   if(r?.accepted!==true)throw Error('Unconfirmed rank response');
   job.settled=true;
   if(!currentJob(job))return;
   let current=null;try{current=await api.session();}catch{}
   if(!currentJob(job))return;
   if(current?.authenticated&&typeof r.viewerScope==='string'&&current.user?.viewerScope===r.viewerScope){
     submitted=true;setSettlement('confirmed','排行榜已更新。');
     showProgress(r.progress);if(!puzzle||r.coins)void coinUI()?.confirm(r.coins,r.viewerScope);
   }else{const message='未能确认当前账号的排行榜状态。';setSettlement('ready',message);status(message);}
   void window.NewPlayRecords?.refresh();
 }catch(e){
   if(!currentJob(job)||job.settled)return;
   const definitive=definitiveRankFailure(e);
   if(definitive){
     job.settled=true;
     if([401,403,404].includes(e.status))accountChanged=true;
     setSettlement('ready',definitive);status(definitive);
   }else if(attempt<2){
     setSettlement('pending','排行榜更新暂未确认，正在重试。');
     job.timer=setTimeout(()=>void submit(job,attempt+1),attempt?2000:800);
   }else{const message='成绩未确认，点排行榜重试。';setSettlement('retry',message);status(message);}
   if(!puzzle||currentRewardRun())coinUI()?.unconfirmed();
 }finally{job.inFlight=false;}
}
const boardRefresh=board.querySelector('[data-board-refresh]'),boardRows=board.querySelector('ol');
const boardMessage=board.querySelector('[data-board-status]'),boardReadout=board.querySelector('[data-board-readout]');
const avatarFor=row=>/^plai-avatar-(00[1-9]|0[12][0-9]|030)$/.test(row.avatarKey)?row.avatarKey:'plai-avatar-001';
function refreshBusy(on){
 boardRefresh.toggleAttribute('data-refresh-busy',on);
 if(on){
   // Keep keyboard focus on the existing button; the request guard handles repeated activation.
   boardRefresh.setAttribute('aria-disabled','true');
   boardRows.setAttribute('aria-busy','true');
 }else{
   boardRefresh.removeAttribute('aria-disabled');
   boardRows.removeAttribute('aria-busy');
 }
}
function refreshError(on){
 boardRefresh.toggleAttribute('data-refresh-error',on);
 const label=on?'刷新失败，重试排行榜':'刷新排行榜';
 boardRefresh.setAttribute('aria-label',label);boardRefresh.title=label;
}
// The additive field is the independent record across verified Jump runs. Legacy rows (or old API
// versions) are 0 by display policy, not evidence of reconstructed play.
function bestComboFor(row){return Number.isSafeInteger(row.bestCombo)&&row.bestCombo>=0&&row.bestCombo<=100000?row.bestCombo:0;}
function boardSnapshot(rows){return JSON.stringify(rows.map(row=>[row.nickname,row.score,avatarFor(row),...(gameId==='jump'?[bestComboFor(row)]:[])]));}
function comboCell(row){
 const cell=document.createElement('span'),value=document.createElement('b');
 cell.className='np-board-combo';cell.textContent='最佳连中 ';value.textContent=String(bestComboFor(row));cell.append(value);return cell;
}
function buildBoardRows(rows){return rows.map((row,index)=>{const li=document.createElement('li'),name=document.createElement('span'),score=document.createElement('strong');name.textContent=row.nickname;name.className='np-board-name';name.title=row.nickname;score.textContent=String(row.score);score.className='np-board-score';if(score.textContent.length>7)li.classList.add('np-board-wide-score');{const rank=document.createElement('span');rank.className='np-board-place';rank.setAttribute('aria-label','第 '+(index+1)+' 名');if(index<3){rank.classList.add(['gold','silver','bronze'][index]);rank.innerHTML=trophy.querySelector('svg').outerHTML;}else rank.textContent=String(index+1);const image=document.createElement('img');image.width=40;image.height=40;image.alt='';const key=avatarFor(row);image.src='assets/game-avatars/'+key+'.webp';image.addEventListener('error',()=>{image.hidden=true;},{once:true});const avatar=document.createElement('span');avatar.className='np-board-avatar';avatar.setAttribute('aria-hidden','true');avatar.append(image);li.append(rank,avatar,name);if(gameId==='jump'){const stats=document.createElement('span');stats.className='np-board-jump-stats';stats.append(score,comboCell(row));li.append(stats);}else li.append(score);}return li;});}
async function list(){
 if(!board.open||activeBoardRead||!api)return;
 const token={};activeBoardRead=token;refreshBusy(true);refreshError(false);
 boardReadout.textContent='正在读取榜单…';
 const sameRead=()=>board.open&&activeBoardRead===token;
 try{
   const epoch=accountEpoch;
   const r=await api.list(gameId);
   if(!sameRead())return;
   if(publicKeyOf(r?.rows)===null)throw Error();
   const snapshot=boardSnapshot(r.rows);
   if(snapshot!==lastBoardRows){
     const scrollTop=boardRows.scrollTop;
     boardRows.replaceChildren(...buildBoardRows(r.rows));
     boardRows.scrollTop=scrollTop;lastBoardRows=snapshot;
   }
   boardMessage.textContent=r.rows.length?'':'总榜还是空的，等待第一个小突破。';
   boardReadout.textContent=r.rows.length?'排行榜已更新。':boardMessage.textContent;
   if(r.viewer&&Number.isInteger(r.viewer.index)&&r.viewer.index>=0&&r.viewer.index<r.rows.length){
     let current=null;try{current=await api.session();}catch{}
     if(!sameRead())return;
     clearSelf();
     if(epoch===accountEpoch&&current?.authenticated&&current.user?.viewerScope===r.viewer.scope){
       const own=boardRows.children[r.viewer.index];if(own){own.classList.add('np-board-self');own.setAttribute('aria-current','true');}
     }
   }else clearSelf();
 }catch{
   if(!sameRead())return;
   refreshError(true);
   if(boardRows.children.length===0)boardMessage.textContent='榜单暂时无法更新，请重试。';
   boardReadout.textContent=boardRows.children.length?'榜单暂时无法更新，已保留上次显示。':'榜单暂时无法更新，请重试。';
 }finally{
   if(activeBoardRead===token){activeBoardRead=null;refreshBusy(false);}
 }
}
function clearSelf(){for(const row of board.querySelectorAll('.np-board-self')){row.classList.remove('np-board-self');row.removeAttribute('aria-current');}}
function resetBoardBusy(){activeBoardRead=null;refreshBusy(false);refreshError(false);boardReadout.textContent='';}
function openBoard(e){
 if(e?.currentTarget===trophy){
  if(trophy.dataset.rankSettlement==='pending')return;
  if(trophy.dataset.rankSettlement==='retry'&&currentJob(settlement)){void submit(settlement,2);return;}
 }
 if(board.open)return;boardReturn=e?.currentTarget||document.activeElement;markRead();board.showModal();document.dispatchEvent(new Event('newplay:account-open'));list();}
function closeBoard(){resetBoardBusy();board.close();document.dispatchEvent(new Event('newplay:account-close'));boardReturn?.focus({preventScroll:true});}
async function recheckViewer(){if(!board.open)return;clearSelf();await list();}
window.addEventListener('focus',recheckViewer);window.addEventListener('pageshow',e=>{if(e.persisted)recheckViewer();});
for(const b of boardButtons)b.addEventListener('click',openBoard);board.querySelector('.np-account-close').addEventListener('click',closeBoard);board.addEventListener('cancel',e=>{e.preventDefault();closeBoard();});board.querySelector('[data-board-refresh]').addEventListener('click',list);

for(const event of ['newplay:account-ready','newplay:account-cleared','newplay:account-deleted'])document.addEventListener(event,()=>{accountEpoch++;clearSelf();if(settlement){if(settlement.timer!==null)clearTimeout(settlement.timer);settlement=null;const message='账号已变更，旧局的上榜结果未确认。';setSettlement('ready',message);status(message);}});
for(const event of ['newplay:account-cleared','newplay:account-deleted'])document.addEventListener(event,()=>{guest?.accountChanged();guest?.abortStart();});
document.addEventListener('newplay:account-cleared',()=>{if(run&&!run.guest)accountChanged=true;});document.addEventListener('newplay:account-deleted',()=>{markRead();publicKey=null;accountChanged=true;resetBoardBusy();lastBoardRows=null;boardRows.replaceChildren();boardMessage.textContent='';if(submitted)status('账号及榜单成绩已注销。');});
setSettlement('ready');
window.NewPlayRanking=Object.freeze({configure(service){if(run||busy)throw Error('Cannot reconfigure active run');api={...service,list:()=>readBoard(service)};window.NewPlayRecords?.configure(api);coinUI()?.configure(service);scheduleWatch();if(puzzle){void restoreGuest().then(restored=>{if(!restored)void begin(true);});}else void restoreGuest();},begin,get pending(){return busy||(puzzle&&restoring);},onEnd:displayResult});controls();if(new URL(location.href).searchParams.get('leaderboard')==='1')setTimeout(()=>document.querySelector(gameId==='jump'?'#jump-board-open':'#board-open')?.click(),0);
})();
