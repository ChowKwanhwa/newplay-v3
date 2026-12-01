((root,create)=>{const api=create();if(typeof module==='object'&&module.exports)module.exports=api;else root.NewPlayStackCoinFlight=api;})(globalThis,()=>{
'use strict';
const lerp=(a,b,t)=>a+(b-a)*t, clip=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const finite=(n,fallback)=>Number.isFinite(n)?n:fallback;
const frameValue=n=>Math.round(n*100)/100;
const curve=(a,b,c,d,t)=>{const k=1-t;return k*k*k*a+3*k*k*t*b+3*k*t*t*c+t*t*t*d;};
function plan({point,stage,token,amount}){
 if(!Number.isSafeInteger(amount)||amount<1||!Number.isFinite(stage?.width)||!Number.isFinite(stage?.height)||
    stage.width<32||stage.height<40||!Number.isFinite(token?.x)||!Number.isFinite(token?.y))return [];
 const start=[clip(finite(point?.[0],stage.width*.5),12,stage.width-12),clip(finite(point?.[1],stage.height*.47),26,stage.height-12)];
 const end=[clip(token.x,10,stage.width-10),clip(token.y,10,stage.height-10)];
 const total=Math.min(amount,4);
 return Array.from({length:total},(_,i)=>{
  const spread=(i-(total-1)/2)*6;
  const ax=clip(start[0]+spread+Math.sign(end[0]-start[0])*6,12,stage.width-12),ay=Math.max(12,start[1]-Math.min(46,24+Math.abs(end[1]-start[1])*.10)-Math.abs(spread)*.45);
  const cx=clip(ax+(end[0]-ax)*.12+spread*2,12,stage.width-12),cy=Math.max(11,Math.min(ay,end[1])-24-Math.abs(spread));
  const ex=clip(end[0]-(end[0]-ax)*.20-spread,12,stage.width-12),ey=Math.max(10,end[1]-22);
  const make=(offset,x,y,scale,turn,opacity)=>({offset,opacity,transform:`translate(${frameValue(x-start[0])}px,${frameValue(y-start[1])}px) scale(${frameValue(scale)}) rotate(${turn}deg)`});
  // The first three keyframes are a coin springing up, not a direct jump to the HUD.
  const frames=[make(0,...start,.57,0,.76),make(.10,lerp(start[0],ax,.64),lerp(start[1],ay,.65),.98,spread,.99),make(.26,ax,ay,1.13,spread*2,1)];
  for(let j=1;j<=8;j++){
   const t=j/8;
   frames.push(make(.26+.74*t,curve(ax,cx,ex,end[0],t),curve(ay,cy,ey,end[1],t),lerp(1.13,.84,t),j===8?0:Math.round(spread*2*(1-t)),1));
  }
  return {start:[...start],end:[...end],frames,duration:550,delay:i*63};
 });
}
return Object.freeze({plan});
});
