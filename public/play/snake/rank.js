(()=>{
'use strict';
const $=id=>document.getElementById(id),board=$('snake-board'),refresh=$('snake-board-refresh'),result=$('snake-rank-result'),resultBoard=$('snake-result-board'),signin=$('snake-rank-signin');
const scopeOk=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const avatarOk=k=>typeof k==='string'&&/^plai-avatar-0(?:0[1-9]|[12][0-9]|30)$/.test(k);
const number=n=>Number.isSafeInteger(n)&&n>=0;
const format=n=>n.toLocaleString('zh-CN');
let api,currentRound,boardEpoch=0,identityEpoch=0,focusReturn;
function status(message,login=false){result.hidden=!message;result.textContent=message;signin.hidden=!login;}
function begin(){
 status('');resultBoard.hidden=true;
 const round={finished:false,identity:identityEpoch};currentRound=round;
 round.token=(async()=>{
  if(!api)return {kind:'error'};
  try{
   const s=await api.session();
   if(round.identity!==identityEpoch)return {kind:'changed'};
   if(s?.authenticated===false)return {kind:'guest'};
   const viewerScope=s?.user?.viewerScope;
   if(s?.authenticated!==true||!scopeOk(viewerScope))return {kind:'error'};
   const token=await api.start({viewerScope});
   if(round.identity!==identityEpoch)return {kind:'changed'};
   if(token?.viewerScope!==viewerScope||typeof token.runId!=='string'||!token.runId||typeof token.key!=='string'||!token.key)return {kind:'error'};
   return {kind:'ready',viewerScope,runId:token.runId,key:token.key};
  }catch(e){return e?.status===401?{kind:'changed'}:{kind:'error'};}
 })();
}
async function finish(score){
 const round=currentRound;
 if(!round||round.finished)return;
 round.finished=true;resultBoard.hidden=false;
 if(!number(score)||score===0){status('本局没有可上榜的分数');return;}
 status('正在记录成绩…');
 const token=await round.token;
 const active=()=>currentRound===round;
 const changed=()=>{if(active())status('登录状态已变化，本局未计入排行榜');};
 if(round.identity!==identityEpoch||token.kind==='changed'){changed();return;}
 if(token.kind==='guest'){if(active())status('登录后，下一局即可上榜',true);return;}
 if(token.kind!=='ready'){if(active())status('暂时无法开始排位，本局未计入排行榜');return;}
 try{
  // A score is bound to the account present at the start of its round.
  const s=await api.session();
  if(round.identity!==identityEpoch||s?.authenticated!==true||s.user?.viewerScope!==token.viewerScope){changed();return;}
  const response=await api.submit({viewerScope:token.viewerScope,runId:token.runId,key:token.key,score});
  if(round.identity!==identityEpoch){changed();return;}
  if(response?.accepted!==true||response.gameId!=='snake'||response.viewerScope!==token.viewerScope||!number(response.bestScore)||(response.bestRank!==null&&(!Number.isSafeInteger(response.bestRank)||response.bestRank<1)))throw Error('invalid_result');
  if(active())status((response.improved?'新纪录':'个人纪录')+(response.bestRank===null?' · 已记录，排名暂不可用':' · 第 '+format(response.bestRank)+' 名'));
  if(board.open)void load();
 }catch(e){if(active())status(e?.status===401||e?.status===403?'登录状态已变化，本局未计入排行榜':'未能确认成绩，打开排行榜查看最新纪录');}
}
function create(tag,cls,text){
 const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;
}
function medal(rank){
 const place=create('span','snake-board-place',rank>3?String(rank).padStart(2,'0'):undefined);
 if(rank>3)return place;
 place.setAttribute('aria-label','第 '+rank+' 名');
 place.style.setProperty('--medal',['#8e5d0e','#506679','#954e2e'][rank-1]);
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');path.setAttribute('fill','currentColor');path.setAttribute('d','M6 3h12v2h3v3a5 5 0 0 1-4.3 4.9A6 6 0 0 1 13 15.9V19h4v2H7v-2h4v-3.1a6 6 0 0 1-3.7-3A5 5 0 0 1 3 8V5h3zm0 4H5v1a3 3 0 0 0 1.4 2.5A6 6 0 0 1 6 9zm13 0h-1v2c0 .5-.1 1-.4 1.5A3 3 0 0 0 19 8z');svg.append(path);place.append(svg);return place;
}
function render(rows,viewer){
 const items=rows.map((row,i)=>{
  const item=create('li');
  if(i<3)item.dataset.podium='';
  if(i===viewer){item.dataset.viewer='';item.setAttribute('aria-current','true');}
  const fallback=()=>{const node=create('span','snake-board-pic fallback','P');node.setAttribute('aria-hidden','true');return node;};
  let portrait;
  if(avatarOk(row.avatarKey)){portrait=create('img','snake-board-pic');portrait.alt='';portrait.loading='lazy';portrait.src='/play/assets/game-avatars/'+row.avatarKey+'.webp';portrait.addEventListener('error',()=>portrait.replaceWith(fallback()),{once:true});}else portrait=fallback();
  const name=create(i<3?'strong':'span','snake-board-name',row.nickname);name.title=row.nickname;if(i===viewer)name.append(create('span','sr-only','（你的成绩）'));
  item.append(medal(i+1),portrait,name,create('strong','snake-board-score',format(row.score)));return item;
 });
 $('snake-board-rows').replaceChildren(...items);
}
async function load(){
 const ticket=++boardEpoch,identity=identityEpoch;refresh.disabled=true;refresh.setAttribute('aria-busy','true');
 const message=$('snake-board-message'),announce=$('snake-board-announce'),scroll=$('snake-board-scroll');
 scroll.setAttribute('aria-busy','true');message.textContent='';message.hidden=true;delete message.dataset.error;announce.textContent='正在刷新排行榜';
 try{
  if(!api)throw Error('unavailable');
  const [data,session]=await Promise.all([api.list(),api.session().catch(()=>null)]);
  if(ticket!==boardEpoch||!board.open)return;
  if(data?.gameId!=='snake'||!Array.isArray(data.rows)||data.rows.some(row=>typeof row?.nickname!=='string'||!number(row.score)))throw Error('invalid_board');
  const scope=session?.authenticated===true?session.user?.viewerScope:null;
  const viewer=identity===identityEpoch&&scopeOk(scope)&&data.viewer?.scope===scope&&Number.isInteger(data.viewer.index)?data.viewer.index:-1;
  render(data.rows,viewer);
  if(!data.rows.length){message.hidden=false;message.textContent='还没有人上榜';}
  announce.textContent=data.rows.length?'排行榜已更新':'还没有人上榜';
 }catch{if(ticket===boardEpoch&&board.open){message.hidden=false;message.dataset.error='';message.textContent='暂时无法更新，请点刷新重试';announce.textContent=message.textContent;}}
 finally{if(ticket===boardEpoch){refresh.disabled=false;refresh.removeAttribute('aria-busy');scroll.removeAttribute('aria-busy');}}
}
function open(){
 if(board.open)return;
 focusReturn=document.activeElement;document.dispatchEvent(new Event('newplay:snake-board-open'));
 board.showModal();$('snake-board-close').focus();void load();
}
$('snake-board-open').addEventListener('click',open);resultBoard.addEventListener('click',open);
$('snake-board-close').addEventListener('click',()=>board.close());
refresh.addEventListener('click',load);
board.addEventListener('close',()=>{boardEpoch++;focusReturn?.focus({preventScroll:true});});
signin.addEventListener('click',()=>window.NewPlayAccount?.open());
for(const name of ['newplay:account-cleared','newplay:account-deleted','newplay:account-ready'])document.addEventListener(name,()=>{identityEpoch++;for(const item of $('snake-board-rows').querySelectorAll?.('[data-viewer]')||[]){delete item.dataset.viewer;item.removeAttribute('aria-current');item.querySelector('.snake-board-name .sr-only')?.remove();}if(currentRound?.finished&&name!=='newplay:account-ready')status('');if(name==='newplay:account-ready')signin.hidden=true;});
window.SnakeRank=Object.freeze({configure(value){api=value;},begin,finish,beginAuthority(){status('');resultBoard.hidden=true;},finishAuthority(r){resultBoard.hidden=false;if(!r?.accepted){status('成绩尚未确认，可继续恢复');return;}status(r.bestScore===null?'本局没有可上榜的分数':(r.improved?'新纪录':'个人纪录')+(r.bestRank===null?' · 已记录，排名暂不可用':' · 第 '+format(r.bestRank)+' 名'));}});
if(new URLSearchParams(location.search).get('leaderboard')==='1')document.addEventListener('DOMContentLoaded',open,{once:true});
})();
