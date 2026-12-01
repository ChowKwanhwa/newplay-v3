/* Local rocket detour: presentation only. No Game, storage, RNG or reward access. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PlaiJumpRocket=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const THRESHOLD=2.2;
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
class Rocket{
 constructor({maxHold=1.2,allowRanked=false}={}){this.threshold=(Number.isFinite(maxHold)&&maxHold>=0?maxHold:1.2)+1;this.allowRanked=allowRanked;this.cancel('init');}
 arm({ranked=false,reduced=false}={}){if(this.active)return false;this.cancel('arm');if(ranked&&!this.allowRanked)return false;this.armed=true;this.reduced=!!reduced;return true;}
 updateHold(rawSeconds,eligible,reduced=this.reduced){
  if(this.active||this.consumed)return false;
  if(!this.armed)return false;
  if(!eligible||!Number.isFinite(rawSeconds)||rawSeconds<0||rawSeconds<this.lastHold){this.cancel('ineligible');return false;}
  this.lastHold=rawSeconds;this.reduced=!!reduced;
  if(rawSeconds+1e-10<this.threshold)return false;
  this.active=true;this.consumed=true;this.armed=false;this.elapsed=0;return true;
 }
 update(dt){if(!this.active||!Number.isFinite(dt)||dt<=0)return false;this.elapsed=Math.min(1.7,this.elapsed+dt);if(this.elapsed>=1.7){this.active=false;return true;}return false;}
 cancel(reason='cancel'){this.active=false;this.armed=false;this.consumed=false;this.elapsed=0;this.lastHold=0;this.reduced=false;this.reason=reason;}
 snapshot(){
  const t=this.elapsed,active=this.active;
  const phase=!active?'idle':t<.6?'rise':t<.95?'burst':'return';
  const rise=smooth(t/.6),back=smooth((t-.95)/.75),height=t<.6?rise:t<.95?1:1-back;
  return {active,consumed:this.consumed,phase,elapsed:t,progress:clamp(t/1.7),reduced:this.reduced,
   offsetY:active?-height*(this.reduced?20:190):0,scale:active?1+height*(this.reduced?.025:.08):1,
   burst:active&&t>=.6&&t<.95?Math.sin(Math.PI*(t-.6)/.35):0,
   trail:active&&!this.reduced&&phase==='rise'?rise:0,alpha:1};
 }
}
return{Rocket,THRESHOLD};
});
