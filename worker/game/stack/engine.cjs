((r,f)=>{const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else r.PlaiStack=api;})(globalThis,()=>{
'use strict';
const H=14, PERFECT=4, EPS=.000001;
const intersect=(a,b,epsilon=PERFECT)=>{const axis=b.axis,dim=axis==='x'?'w':'d',s=b[axis]-a[axis];
 if(Math.abs(s)<=epsilon)return{tile:{...a,z:b.z},perfect:true,offcut:null};
 const lo=Math.max(a[axis],b[axis]),hi=Math.min(a[axis]+a[dim],b[axis]+b[dim]);if(hi-lo<=EPS)return{tile:null,perfect:false,offcut:{...b}};
 const tile={...b,[axis]:lo,[dim]:hi-lo};const offcut=s<0?{...b,[dim]:lo-b[axis]}:{...b,[axis]:hi,[dim]:b[axis]+b[dim]-hi};
 return{tile,perfect:false,offcut};
};
class Stack{
 constructor(){this.reset();}
 reset(){this.layers=[{x:-52,y:-52,w:104,d:104,z:0}];this.score=0;this.chain=0;this.phase='ready';this.moving=null;}
 start(){if(this.phase!=='ready')return false;this.phase='play';this.spawn();return true;}
 spawn(){const a=this.layers.at(-1),axis=this.score%2===0?'x':'y',side=Math.floor(this.score/2)%2===0?-1:1;this.moving={...a,z:a.z+H,axis,side,t:0};this.tick(0);}
 tick(dt){if(this.phase!=='play'||!Number.isFinite(dt)||dt<0)return;const m=this.moving,a=this.layers.at(-1),period=Math.max(1.16,2.42-this.score*.047);m.t=(m.t+dt)%period;
  const q=1-Math.abs(2*m.t/period-1);m[m.axis]=a[m.axis]+m.side*(1-2*q)*137;}
 place(){if(this.phase!=='play')return null;const b=this.moving, result=intersect(this.layers.at(-1),b);if(!result.tile){this.phase='over';this.moving=null;return result;}
 this.chain=result.perfect?this.chain+1:0;this.score++;this.layers.push(result.tile);this.spawn();return result;}
}
return {Stack,intersect,H,PERFECT};
});
