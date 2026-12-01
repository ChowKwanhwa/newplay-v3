/* Shared browser-session demonstration ledger. No network, account or monetary value. */
(function(root){
 'use strict';
 const KEY='newplay.v10.demo-ledger', VERSION=2;
 const amount=n=>Number.isSafeInteger(n)&&n>=0;
 const clone=o=>JSON.parse(JSON.stringify(o));
 const initial=()=>({schemaVersion:VERSION,balance:40,reserved:0,ledger:[],task:null,quote:null,sequence:0,revision:0,events:{}});
 function valid(s){
  if(!s||!amount(s.balance)||!amount(s.reserved)||![0,8,12].includes(s.reserved)||!Number.isSafeInteger(s.balance+s.reserved)||!amount(s.sequence)||!Array.isArray(s.ledger)||s.ledger.length>60)return false;
  if(!s.ledger.every(r=>r&&typeof r.type==='string'&&amount(r.amount)&&Number.isFinite(r.at)))return false;
  if(s.task&&(!amount(s.task.id)||!['music','fashion'].includes(s.task.kind)||s.task.cost!==(s.task.kind==='music'?8:12)||s.reserved!==s.task.cost||!['processing','sync'].includes(s.task.phase)||!Number.isFinite(s.task.started)))return false;
  if(!s.task&&s.reserved!==0)return false;
  if(s.schemaVersion!==undefined&&s.schemaVersion!==VERSION)return false;
  if(s.schemaVersion===VERSION){
   if(!amount(s.revision)||!s.events||typeof s.events!=='object'||Array.isArray(s.events)||Object.keys(s.events).length>10000)return false;
   if(!Object.entries(s.events).every(([id,e])=>eventId(id)&&e&&e.id===id&&['credit','spend'].includes(e.direction)&&amount(e.amount)&&e.amount>0&&typeof e.type==='string'&&Number.isFinite(e.at)))return false;
  }
  return true;
 }
 function migrate(s){if(!valid(s))throw Error('演示账本数据无法识别，未重置原记录。');const next=clone(s);if(next.schemaVersion!==VERSION){next.schemaVersion=VERSION;next.revision=0;next.events={};}return next;}
 function record(s,type,n,extra={}){s.ledger.unshift({type,amount:n,at:Date.now(),...extra});s.ledger=s.ledger.slice(0,60);}
 function sequence(s){if(s.sequence>=Number.MAX_SAFE_INTEGER)throw Error('演示记录已满，请重新开启浏览器会话。');return ++s.sequence;}
 function quote(s,kind,input,now=Date.now()){if(s.task)throw Error('任务尚未结束');if(!['music','fashion'].includes(kind)||typeof input!=='string'||input.trim().length<2||input.length>300)throw Error('请填写 2–300 字的灵感');s.lastInput=input.trim();s.lastKind=kind;s.quote={id:sequence(s),kind,input:input.trim(),cost:kind==='music'?8:12,expires:now+60000};return s.quote;}
 function start(s,input,kind,result,now=Date.now()){const q=s.quote;if(s.task)throw Error('已有任务，请勿重复确认');if(!q||q.expires<=now){s.quote=null;throw Error('报价已过期，请重新获取');}if(q.input!==input.trim()||q.kind!==kind)throw Error('输入已改变，请重新报价');if(q.cost!==(kind==='music'?8:12))throw Error('报价无法识别，请重新获取');if(s.balance<q.cost)throw Error('可用示例 NewCoin 不足，可体验跳一跳获得示例奖励后再试');const id=sequence(s);s.balance-=q.cost;s.reserved=q.cost;s.task={id,kind:q.kind,cost:q.cost,result,phase:'processing',started:now};s.quote=null;record(s,'AI 创作预占',q.cost,{source:'ai',direction:'reserve',taskId:id});return s.task;}
 function finish(s,id,outcome){if(!s.task||s.task.id!==id)return false;if(!['sync','success','cancel','failure'].includes(outcome))throw Error('未知任务结果');const t=s.task;if(outcome==='sync'){if(t.phase==='sync')return false;t.phase='sync';record(s,'AI 样例可用，账务待同步',0,{source:'ai',direction:'status',taskId:id});return true;}if(outcome==='success'){record(s,'AI 创作结算',t.cost,{source:'ai',direction:'settle',taskId:id});}else{s.balance+=t.cost;record(s,outcome==='cancel'?'AI 取消释放':'AI 失败释放',t.cost,{source:'ai',direction:'release',taskId:id});}s.reserved=0;s.task=null;return true;}
 function eventId(id){return typeof id==='string'&&id.length>0&&id.length<=200&&/^[A-Za-z0-9._:-]+$/.test(id)&&!['__proto__','constructor','prototype'].includes(id);}
 const fail=(code,message)=>({ok:false,code,message});
 function createStore(providedStorage){
  const storage=()=>providedStorage===undefined?root.sessionStorage:providedStorage;
  function write(state){let stored=false;try{const serialized=JSON.stringify(state);storage().setItem(KEY,serialized);stored=true;if(storage().getItem(KEY)!==serialized)return {...fail('VERIFY_FAILED','账本保存结果暂时无法确认，请重试；不会重复记账。'),uncertain:true};return {ok:true,state};}catch(e){const error=fail('STORAGE_UNAVAILABLE','浏览器会话存储不可用，NewCoin 尚未确认入账或扣除。请允许存储后重试。');return stored?{...error,uncertain:true}:error;}}
  function read(){try{const raw=storage().getItem(KEY);if(raw===null){const fresh=initial();return write(fresh);}let parsed;try{parsed=JSON.parse(raw);}catch(e){return fail('INVALID_STATE','演示账本无法读取，原记录未被重置。');}let state;try{state=migrate(parsed);}catch(e){return fail('INVALID_STATE',e.message);}if(parsed.schemaVersion!==VERSION)return write(state);return {ok:true,state};}catch(e){return fail('STORAGE_UNAVAILABLE','浏览器会话存储不可用，无法读取示例 NewCoin 余额。');}}
  function transaction(mutator){const current=read();if(!current.ok)return current;const state=clone(current.state);let value;try{value=mutator(state);}catch(e){return fail('REJECTED',e.message);}if(!valid(state))return fail('INVALID_CHANGE','演示账本校验失败，本次操作未保存。');if(JSON.stringify(state)===JSON.stringify(current.state))return {ok:true,state:current.state,value,applied:false};if(current.state.revision>=Number.MAX_SAFE_INTEGER)return fail('LIMIT','演示账本已满，请重新开启浏览器会话。');state.revision=current.state.revision+1;const saved=write(state);return saved.ok?{...saved,value,applied:true}:saved;}
  function transfer(direction,id,n,label,meta={}){
   if(!eventId(id)||!amount(n)||n<=0||typeof label!=='string'||!label.trim()||label.length>100)return fail('INVALID_EVENT','NewCoin 事件参数无效，未记账。');
   let receipt,duplicate=false;
   const result=transaction(s=>{if(Object.prototype.hasOwnProperty.call(s.events,id)){receipt=s.events[id];if(receipt.direction!==direction||receipt.amount!==n)throw Error('事件编号与原记录不一致，未重复处理。');duplicate=true;return;}
    if(Object.keys(s.events).length>=10000)throw Error('本机会话演示记录已满，请重新开启浏览器会话。');
    if(direction==='spend'&&s.balance<n)throw Error('可用示例 NewCoin 不足；预占中的 NewCoin 不能用于本次消耗。');
    if(direction==='credit'&&!Number.isSafeInteger(s.balance+s.reserved+n))throw Error('示例余额已达到安全上限，奖励未入账。');
    const safeMeta={};if(meta.game==='tower')safeMeta.game='tower';if(typeof meta.runId==='string')safeMeta.runId=meta.runId.slice(0,160);if(amount(meta.platformId))safeMeta.platformId=meta.platformId;
    const source=safeMeta.game==='tower'?'tower':'jump';receipt={id,direction,amount:n,type:label.trim(),at:Date.now(),source,meta:safeMeta};s.events[id]=receipt;s.balance+=direction==='credit'?n:-n;record(s,receipt.type,n,{id,direction,source,meta:safeMeta,at:receipt.at});
   });return result.ok?{...result,applied:!duplicate,receipt:clone(receipt)}:result;
  }
  function reset(){return transaction(s=>{if(s.task)throw Error('请先完成或取消进行中的 AI 演示任务。');const fresh=initial();fresh.events=s.events;fresh.sequence=s.sequence;fresh.revision=s.revision;Object.keys(s).forEach(k=>delete s[k]);Object.assign(s,fresh);});}
  return {read,get:read,transaction,credit:(...args)=>transfer('credit',...args),spend:(...args)=>transfer('spend',...args),reset,key:KEY};
 }
 const model={initial,valid,migrate,quote,start,finish,createStore,KEY,VERSION};root.NewPlayDemoModel=model;if(typeof module!=='undefined')module.exports=model;else root.NewPlayDemoLedger=createStore();
})(typeof window!=='undefined'?window:globalThis);
