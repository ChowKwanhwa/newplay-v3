((root,create)=>{const api=create();if(typeof module==='object'&&module.exports)module.exports=api;else root.NewPlayStackTowerEffects=api;})(globalThis,()=>{
'use strict';
const TAU=Math.PI*2, between=(a,b,t)=>a+(b-a)*t, clamp=n=>Math.max(0,Math.min(1,n));
const PALETTES=[
 {base:'#8dffe1',edge:'#ebfff6',accent:'#4adfc0'},
 {base:'#9cf0ff',edge:'#f0fdff',accent:'#59dbfe'},
 {base:'#b9b2ff',edge:'#f6ecff',accent:'#92ffd9'},
 {base:'#ffeab9',edge:'#fff9e5',accent:'#8dfbfa'},
 {base:'#b1f9ee',edge:'#fffbea',accent:'#ffe0a0'},
];
const THIRTY=Object.freeze({score:30,form:'mint-rise',palette:Object.freeze({base:'#a7ffe0',edge:'#effff2',accent:'#53f2ba'}),duration:1.38});
const SPOKES=Object.freeze(Array.from({length:8},(_,i)=>{
 const a=(i+.19)*TAU/8,r=45+(i*19%18);
 return Object.freeze([Math.cos(a)*r,Math.sin(a)*r*.76]);
}));
const FORMS=['sweep','facets','aurora','converge','crown'];
function milestone(score){
 if(!Number.isSafeInteger(score)||score<10||score%10)return null;
 if(score===30)return THIRTY;
 const step=score/10-1,style=step%FORMS.length,cycle=Math.floor(step/FORMS.length);
 return {score,form:FORMS[style],palette:PALETTES[(style+cycle)%PALETTES.length],duration:[.93,1.04,1.16,1.18,1.25][style]};
}
function createPulse(){
 let event=null,age=0,playedThirty=false;
 return {reset(){event=null;age=0;playedThirty=false;},cancelThirty(){if(event===THIRTY)event=null;},settled(score){
   const next=milestone(score);
   if(next===THIRTY){if(playedThirty)return false;playedThirty=true;}
   if(next){event=next;age=0;return true;}return false;
 },frame(dt,reduced){
   if(!event)return null;
   if(Number.isFinite(dt)&&dt>0)age+=Math.min(.05,dt);
   const duration=reduced?(event===THIRTY?.95:.76):event.duration;
   if(age>=duration){event=null;return null;}
   return {...event,t:age/duration,reduced:!!reduced};
 }};
}
function faces(p,q,r,s,drop){
 return {top:[p,q,r,s],front:[s,r,[r[0],r[1]+drop],[s[0],s[1]+drop]],side:[r,q,[q[0],q[1]+drop],[r[0],r[1]+drop]]};
}
function path(ctx, points){
 ctx.beginPath();for(let i=0;i<points.length;i++){const p=points[i];if(i)ctx.lineTo(...p);else ctx.moveTo(...p);}ctx.closePath();
}
function coat(ctx,points,color,alpha,stroke=false){
 if(alpha<.009)return;
 ctx.globalAlpha=alpha;path(ctx,points);ctx.fillStyle=color;ctx.fill();
 if(stroke){ctx.strokeStyle=color;ctx.stroke();}
}
const bell=(distance,width)=>clamp(1-Math.abs(distance)/width)**2;
function energy(event,index){
 if(!event||index>event.score)return 0;
 if(event.reduced)return event.form==='mint-rise'?.15:.22;
 const {t,score,form}=event,base=Number.isFinite(event.visibleBase)?Math.min(score-1,Math.max(0,event.visibleBase)):0,
 n=clamp((index-base)/(score-base)),fade=clamp((1-t)/.31),floor=.088*Math.sin(Math.PI*t);
 switch(form){
 case 'mint-rise':{
  const head=t*2.24-.14,quiet=clamp((1-t)/.44);
  return clamp(quiet*(floor+.66*bell(n-head,.31)+.18*bell(n-head+.29,.40)));
 }
 case 'sweep':return clamp((floor+.51*bell(n-(t*1.38-.15),.23))*fade);
 case 'facets':return clamp((floor+.58*bell(n-(t*1.45-.2),.19)+.17*bell(n-(t*1.45-.4),.22))*fade);
 case 'aurora':return clamp((floor+.34*(.5+.5*Math.sin(n*16-t*TAU*1.65)))*fade*Math.min(1,t*8));
 case 'converge':return clamp((floor+.38*bell(n-(.09+t*.93),.29)+.34*bell(n-(1-t*.33),.19))*fade);
 case 'crown':return clamp((floor+.40*bell(n-(t*2.05-.17),.32)+.19*bell(n-1,.41)*Math.min(1,t*5))*fade);
 default:return 0;
 }
}
function mix(a,b,t){return [between(a[0],b[0],t),between(a[1],b[1],t)];}
function stripe(ctx,face,col,a,v,width=.12){
 if(a<.02)return;
 const [p,q,r,s]=face,l=clamp(v-width),u=clamp(v+width);
 if(u-l<.02)return;
 coat(ctx,[mix(p,s,l),mix(q,r,l),mix(q,r,u),mix(p,s,u)],col,a);
}
function paintLayer(ctx,g,index,event){
 const a=energy(event,index);if(a<=.009)return;
 const {palette,form,t,reduced}=event;
 ctx.save();
 try{
  ctx.lineWidth=1;
  coat(ctx,g.front,palette.base,a*.72);coat(ctx,g.side,palette.accent,a*.55);
  if(reduced){coat(ctx,g.top,palette.edge,a*.6);return;}
  const k=index%3, [p,q,r,s]=g.top, m=mix(mix(p,r,.48),mix(q,s,.48),.35);
  if(form==='facets'){
   const options=[[p,q,m],[q,r,m],[r,s,m]];coat(ctx,options[(k+Math.floor(t*5))%3],palette.edge,a*.85,true);
   coat(ctx,options[(k+1+Math.floor(t*5))%3],palette.accent,a*.44);
  }else if(form==='aurora'){
   const pathY=.5+.29*Math.sin(index*.58-t*TAU*1.4);
   stripe(ctx,g.front,palette.edge,a*.57,pathY,.10);stripe(ctx,g.side,palette.accent,a*.87,1-pathY,.10);
  }else if(form==='converge'){
   const offset=clamp(t*1.55),v=clamp(.74-offset*.65);stripe(ctx,g.front,palette.edge,a*.87,v,.08);stripe(ctx,g.side,palette.edge,a*.66,v,.08);
   coat(ctx,[p,mix(p,q,offset),m,mix(p,s,offset)],palette.base,a*.7);
  }else{
   coat(ctx,g.top,palette.edge,a*.52);
   stroke(ctx,[s,r,q],palette.edge,a*(form==='crown'?.76:.56),1.1);
  }
 }finally{ctx.restore();}
}
function stroke(ctx,pts,color,alpha,width){
 if(alpha<.015)return;
 ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;
 ctx.beginPath();for(let i=0;i<pts.length;i++){if(i)ctx.lineTo(...pts[i]);else ctx.moveTo(...pts[i]);}
 ctx.stroke();
}
function paintTop(ctx,g,scale,event){
 if(!event||event.reduced||event.form==='sweep'||event.form==='mint-rise')return;
 const {t,palette,form}=event,alpha=clamp((t-.18)/.19)*clamp((.96-t)/.32);
 if(alpha<=.015)return;
 const [p,q,r,s]=g.top,center=mix(p,r,.5),radius=Math.min(31*scale,Math.max(7,(q[0]-s[0])*.27));
 ctx.save();
 try{
  if(form==='crown'){
   // Illuminate the collar on both vertical faces so the crown remains legible behind the incoming slab.
   const front=g.front,side=g.side;
   stripe(ctx,front,palette.edge,alpha*.48,.31,.085);
   stripe(ctx,side,palette.accent,alpha*.52,.31,.085);
   stroke(ctx,[mix(front[0],front[3],.84),mix(front[1],front[2],.84),mix(side[1],side[2],.84)],palette.edge,alpha*.63,1.35);
   const jewels=[[-.68,-5,.15,11],[-.25,-11,.20,17],[.20,-15,.23,21],[.62,-6,.16,13]];
   for(const [side,y,width,height] of jewels){
    const x=center[0]+side*radius, yy=center[1]+y*scale-radius*.19,ww=width*radius,hh=height*scale;
    coat(ctx,[[x-ww,yy],[x,yy-hh],[x+ww,yy],[x,yy+hh*.47]],palette.accent,alpha*.46,true);
    coat(ctx,[[x,yy-hh],[x+ww,yy],[x,yy+hh*.47]],palette.edge,alpha*.60);
   }
   stroke(ctx,[mix(s,r,.5),[center[0],center[1]-scale*6],mix(r,q,.5)],palette.edge,alpha*.7,1.35);
  }else if(form==='converge'){
   const reach=clamp(1-t*1.22);
   for(const edge of [p,q,r,s])stroke(ctx,[mix(center,edge,reach),mix(center,edge,reach*.34)],palette.edge,alpha*.77,1.6);
   const v=(3+5*t)*scale;coat(ctx,[[center[0]-v,center[1]],[center[0],center[1]-v*.56],[center[0]+v,center[1]],[center[0],center[1]+v*.56]],palette.edge,alpha*.86);
  }else{
   ctx.globalAlpha=alpha*(form==='aurora'?.62:.68);ctx.strokeStyle=form==='aurora'?palette.accent:palette.edge;ctx.lineWidth=1.3;
   ctx.beginPath();ctx.ellipse(center[0],center[1]-scale*2,radius*(.76+.24*t),Math.max(2,radius*.30),0,form==='aurora'?t*TAU:0,form==='aurora'?t*TAU+Math.PI*1.52:TAU);ctx.stroke();
  }
 }finally{ctx.restore();}
}
function paintThirtyBehind(ctx,event,x,y,w,h,scale){
 if(event?.form!=='mint-rise'||event.reduced||event.t<.37)return;
 // Both bursts reuse eight immutable points and a small number of batched paths,
 // entirely behind the slabs. No glow buffer, additive passes or per-particle objects.
 const f=Math.max(.77,Math.min(1.25,scale)),cx=Math.max(w*.23,Math.min(w*.77,x));
 const cy=Math.max(h*.25,Math.min(h*.52,y));
 const spread=Math.min(w*.30,112*f);
 ctx.save();
 try{
  ctx.fillStyle='#fff3c7';ctx.lineCap='round';;
  for(let side=-1;side<=1;side+=2){
   const onset=side===-1?.49:.56,xx=cx+side*spread,yy=cy-(side===1?29:14)*f;
   const ascent=(event.t-onset+.12)/.12;
   if(ascent>=0&&ascent<1){
    const y2=yy+51*f*(1-ascent)**2, x2=xx-side*15*f*(1-ascent);
    ctx.strokeStyle='#ffe18a';ctx.lineWidth=2.35*f;
    ctx.globalAlpha=.95*Math.sin(Math.PI*ascent)**.44;
    ctx.beginPath();ctx.moveTo(x2-side*2*f,y2+15*f);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.fillRect(x2-1,y2-1,2*f,2*f);
   }
   const t=clamp((event.t-onset)/.37);
   const a=clamp(t*12)*clamp((1-t)/.68);if(a<.02)continue;
   const e=(.15+.83*(1-(1-t)**2))*f,gravity=20*t*t*f;
   ctx.globalAlpha=a*.94;ctx.strokeStyle='#ffcb55';ctx.lineWidth=3.1*f;
   ctx.beginPath();
   for(const [dx,dy] of SPOKES){
    ctx.moveTo(xx+dx*e*.49,yy+dy*e*.49+gravity);
    ctx.lineTo(xx+dx*e,yy+dy*e+gravity);
   }
   ctx.stroke();
   // A narrow white-gold core nested in the gold rays makes a clear firework
   // silhouette without filters/surfaces. A compact central four-point spark fades early.
   ctx.strokeStyle='#fff4c2';ctx.lineWidth=1.12*f;ctx.globalAlpha=a*.98;
   ctx.beginPath();
   for(const [dx,dy] of SPOKES){
    ctx.moveTo(xx+dx*e*.40,yy+dy*e*.40+gravity);
    ctx.lineTo(xx+dx*e*.82,yy+dy*e*.82+gravity);
   }
   ctx.stroke();
   const glint=clamp((.72-t)/.4)*8*f;
   if(glint>0){
    const y0=yy+gravity;ctx.globalAlpha=a*.92;ctx.beginPath();
    ctx.moveTo(xx,y0-glint);ctx.lineTo(xx+glint*.22,y0-glint*.22);ctx.lineTo(xx+glint*.72,y0);
    ctx.lineTo(xx+glint*.22,y0+glint*.22);ctx.lineTo(xx,y0+glint);
    ctx.lineTo(xx-glint*.22,y0+glint*.22);ctx.lineTo(xx-glint*.72,y0);ctx.lineTo(xx-glint*.22,y0-glint*.22);
    ctx.closePath();ctx.fill();
   }
   ctx.globalAlpha=a*.95;
   for(let i=0;i<SPOKES.length;i+=2){
    const [dx,dy]=SPOKES[i];ctx.fillRect(xx+dx*e*1.08,yy+dy*e*1.08+gravity,2.7*f,2.7*f);
   }
  }
 }finally{ctx.restore();}
}
return Object.freeze({milestone,createPulse,faces,paintLayer,paintTop,paintThirtyBehind,energy});
});
