(function(g){
'use strict';
function create(){
 let active=[];
 function add(origin,now){
  const {x,y}=origin;
  if(!Number.isFinite(x)||!Number.isFinite(y))return;
  const source=Array.isArray(origin.trail)?origin.trail.filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)).slice(0,12):[];
  const points=[{x,y},...source],count=points.length;
  const shards=points.flatMap((p,i)=>Array.from({length:i===0?8:2},(_,j)=>{
   const angle=(i*1.921+j*2.399), speed=17+((i*39+j*19)%64);return {x:p.x,y:p.y,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,angle,delay:i/count*134,glint:(i+j)%3,r:1.7+((i*23+j*17)%7)*.38};
  }));
  active.push({x,y,points,shards,t:now}); if(active.length>4)active.shift();
 }
 function draw(ctx,now,project,w,h,reduce=false){
  active=active.filter(v=>now-v.t<1480);
  for(const v of active){
   const dt=Math.max(0,now-v.t),p=project(v),visible=p.x>=-28&&p.x<=w+28&&p.y>=-28&&p.y<=h+28;
   ctx.save();
   if(!reduce&&dt<800){
    for(const f of v.shards){
     const u=(dt-f.delay)/670;if(u<0||u>=1)continue;const d=1-(1-u)**2;
     const q=project({x:f.x+f.dx*d,y:f.y+f.dy*d});
     if(q.x<-8||q.x>w+8||q.y<-8||q.y>h+8)continue;
     ctx.save();ctx.translate(q.x,q.y);ctx.rotate(f.angle+u*3);ctx.globalAlpha=(1-u)*.92;
     ctx.fillStyle=['#fff2b0','#f8b554','#fffbf4'][f.glint];ctx.strokeStyle='#9d5c49';ctx.lineWidth=.85;
     const r=f.r*(1-u*.52);ctx.beginPath();ctx.moveTo(0,-r*1.25);ctx.lineTo(r,0);ctx.lineTo(0,r*.9);ctx.lineTo(-r,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    }
   }
   if(visible){
    if(dt<610){
     const a=dt/610,r=reduce?12:10+a*33;ctx.globalAlpha=(1-a)*.9;
     ctx.strokeStyle='#98663c';ctx.lineWidth=4;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.stroke();
     ctx.strokeStyle='#fff5ba';ctx.lineWidth=2.2;ctx.stroke();
    }
    if(dt>100&&dt<1420){
     ctx.globalAlpha=Math.min(1,(dt-100)/100,(1420-dt)/240);ctx.fillStyle='#24384c';ctx.beginPath();
     ctx.roundRect(p.x-20,p.y-27,40,16,8);ctx.fill();ctx.fillStyle='#fff2ae';ctx.font='750 10px system-ui';ctx.textAlign='center';ctx.fillText('残晶',p.x,p.y-15.5);
    }
   }
   ctx.restore();
  }
 }
 return {add,draw,clear(){active=[]},count(){return active.length}};
}
g.SnakeTakedown={create};
})(globalThis);
