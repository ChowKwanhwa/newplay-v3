/* Same-session write-ahead outbox for Surprise and fire rewards. Not a real currency wallet. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.NewPlaySurprisePending=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const KEY='newplay.plaiJump.surprise-pending.v1';
function validEntry(e){return e&&typeof e.runId==='string'&&/^[A-Za-z0-9._:-]{1,140}$/.test(e.runId)&&Number.isSafeInteger(e.platformId)&&e.platformId>0&&e.id==='jump:'+e.runId+':platform:'+e.platformId&&((e.fire===true&&e.surprise===false&&e.amount===4&&e.platformId%5!==0&&e.platformId%6!==0&&e.platformId%7!==0)||(e.fire!==true&&e.platformId%10===0&&e.platformId%6!==0&&[5,8,12].includes(e.amount)&&e.surprise===true));}
function createStore(provided){const storage=()=>provided===undefined?root.sessionStorage:provided;
 function read(){try{const raw=storage().getItem(KEY);if(raw===null)return{ok:true,entries:[],raw:null};const s=JSON.parse(raw);if(s.version!==1||!Array.isArray(s.entries)||s.entries.length>200||!s.entries.every(validEntry)||new Set(s.entries.map(e=>e.id)).size!==s.entries.length)return{ok:false,message:'能量台待入账队列无法识别，原数据未重置。'};return{ok:true,entries:s.entries,raw};}catch(_){return{ok:false,message:'无法读取 能量台待入账队列；未确认持久化。'};}}
 function write(entries,expected){let written=false;try{const st=storage();if(st.getItem(KEY)!==expected)return{ok:false,message:'能量台队列刚有更新，请重试。'};const raw=JSON.stringify({version:1,entries});st.setItem(KEY,raw);written=true;if(st.getItem(KEY)!==raw)return{ok:false,uncertain:true,message:'能量台保存结果待确认，请重试。'};return{ok:true,entries};}catch(_){return{ok:false,uncertain:written,message:'能量台待入账奖励尚未确认保存；请勿刷新，并在设置中重试。'};}}
 function enqueue(entry){const e={id:entry.id,runId:entry.runId,platformId:entry.platformId,amount:entry.amount,surprise:entry.surprise===true,...(entry.fire===true?{fire:true}:{})};if(!validEntry(e))return{ok:false,message:'能量台奖励数据无效。'};const r=read();if(!r.ok)return r;const old=r.entries.find(x=>x.id===e.id);if(old)return old.amount===e.amount&&!!old.fire===!!e.fire?{ok:true,entries:r.entries}:{ok:false,message:'能量台奖励编号冲突，未改写。'};if(r.entries.length>=200)return{ok:false,message:'能量台待入账队列已满，请先重试已有奖励。'};return write([...r.entries,e],r.raw);}
 function remove(id){const r=read();if(!r.ok)return r;const entries=r.entries.filter(x=>x.id!==id);return entries.length===r.entries.length?r:write(entries,r.raw);}
 return{read,enqueue,remove};
}
return{KEY,validEntry,createStore};
});
