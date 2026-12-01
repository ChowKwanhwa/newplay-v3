(()=>{'use strict';
const gameId=document.querySelector('#jump-canvas')?'jump':'2048',current=document.querySelector(gameId==='jump'?'#jump-score':'#score');
const personalLabel=document.querySelector('[data-personal-label]'),personalNode=document.querySelector('[data-personal-record]'),globalNode=document.querySelector('[data-global-record]'),gap=document.querySelector('[data-record-gap]');
if(!current||!personalNode||!globalNode||!gap)return;
let api=null,epoch=0,personal=null,globalBest=null,phase='unknown';
const valid=n=>Number.isSafeInteger(n)&&n>=0,number=node=>{const t=(node?.textContent||'').replaceAll(',','').trim();return /^\d+$/.test(t)&&valid(Number(t))?Number(t):null;};
function text(node,value){if(node.textContent!==value)node.textContent=value;}
function render(){const value=personal,score=number(current);text(personalLabel,'个人纪录');text(personalNode,phase==='anonymous'?'登录查看':value===null?'—':String(value));text(globalNode,globalBest===null?'—':String(globalBest));personalNode.classList.toggle('np-record-login',phase==='anonymous');personalNode.classList.toggle('np-record-long',String(value??'').length>7);globalNode.classList.toggle('np-record-long',String(globalBest??'').length>7);current.classList.toggle('np-current-long',String(score??'').length>4);
 const reference=value;let message='';if(globalBest!==null&&reference!==null){if(reference<globalBest)message='个人纪录距榜首 '+(globalBest-reference)+' 分';else if(reference===globalBest)message='个人纪录已追平榜首';else message='个人纪录高于当前榜首';}text(gap,message);
}
async function refresh(){if(!api)return;const ticket=++epoch;const [list,session,own]=await Promise.allSettled([api.list(gameId),api.session(),Promise.resolve().then(()=>api.personal(gameId))]);if(ticket!==epoch)return;
 const rows=list.status==='fulfilled'&&Array.isArray(list.value?.rows)?list.value.rows:null;globalBest=rows?.length&&valid(rows[0]?.score)?rows[0].score:null;personal=null;phase='unknown';
 if(session.status==='fulfilled'){if(session.value?.authenticated===true){phase='authenticated';const scope=session.value.user?.viewerScope,record=own.status==='fulfilled'?own.value:null;if(typeof scope==='string'&&record?.viewerScope===scope&&record.gameId===gameId&&valid(record.bestScore))personal=record.bestScore;}else if(session.value?.authenticated===false)phase='anonymous';}render();
}
function changed(){epoch++;personal=null;phase='unknown';render();void refresh();}
for(const event of ['newplay:account-ready','newplay:account-cleared','newplay:account-deleted'])document.addEventListener(event,changed);
window.addEventListener('focus',changed);window.addEventListener('pageshow',event=>{if(event.persisted)changed();});
new MutationObserver(render).observe(current,{childList:true,subtree:true,characterData:true});
window.NewPlayRecords=Object.freeze({snapshot(){return{authenticated:phase==='authenticated',personal,globalBest};},configure(service){api=service;void refresh();},refresh});render();
})();
