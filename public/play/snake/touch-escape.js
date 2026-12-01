/* Only a pair of short primary touch contacts on the game canvas. No click binding. */
(function(root){'use strict';function create({trigger,canPlay,now=e=>Number.isFinite(e?.timeStamp)?e.timeStamp:performance.now()}){let first=null;const active=new Map();const clear=()=>{first=null;for(const p of active.values())p.blocked=true;};
function down(e,canvas){if(e.pointerType!=='touch')return;const at=now(e),eligible=e.target===canvas&&canPlay()&&e.isTrusted!==false&&e.isPrimary!==false;const p={x:e.clientX,y:e.clientY,at,moved:0,blocked:!eligible||active.size>0};if(active.size){clear();p.blocked=true;}if(!eligible)first=null;active.set(e.pointerId,p);}
function move(e){const p=active.get(e.pointerId);if(!p)return;p.moved=Math.max(p.moved,Math.hypot(e.clientX-p.x,e.clientY-p.y));if(p.moved>10){p.blocked=true;first=null;}}
function up(e){const p=active.get(e.pointerId);if(!p)return;active.delete(e.pointerId);const at=now(e);if(p.blocked||active.size||!canPlay()||e.isTrusted===false||at-p.at>160||p.moved>10||Math.hypot(e.clientX-p.x,e.clientY-p.y)>10){clear();return;}
const point={x:e.clientX,y:e.clientY,at};if(first&&at-first.at<=240&&Math.hypot(point.x-first.x,point.y-first.y)<=28){first=null;e.preventDefault?.();trigger();}else first=point;}
function cancel(e){const had=active.delete(e?.pointerId);if(had||e?.type!=='lostpointercapture')clear();}
return{down,move,up,cancel,reset(){active.clear();first=null;}};}
function bind(arena,canvas,options){const gesture=create(options);arena.addEventListener('pointerdown',e=>gesture.down(e,canvas),true);arena.addEventListener('pointermove',e=>gesture.move(e),true);arena.addEventListener('pointerup',e=>gesture.up(e),true);for(const n of['pointercancel','lostpointercapture'])arena.addEventListener(n,e=>gesture.cancel(e),true);return gesture;}
const api={create,bind};if(typeof module==='object'&&module.exports)module.exports=api;else root.SnakeTouchEscape=api;})(typeof window!=='undefined'?window:globalThis);
