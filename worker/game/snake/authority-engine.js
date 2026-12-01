(function(g){
'use strict';
const TAU=2*Math.PI, CHUNK=235, LIMIT=620;
const DASH={duration:.60,cooldown:8,factor:1.65,price:2,phaseDuration:.90,escapeFactor:3,escapeExitDuration:.18,phaseCooldown:0,aiWindup:.26,aiDuration:.62,aiCooldown:3.8,holdFactor:1.65,holdCost:1.8,holdFloor:10};
const FOOD={spark:{r:3.7,mass:.38,score:10,color:'#65fae0'},berry:{r:6.3,mass:1.25,score:24,color:'#f488b4'},crystal:{r:10,mass:2.9,score:55,color:'#b6a7ff'},drop:{r:7,mass:1.95,score:32,color:'#ffd983'},coin:{r:9.8,mass:0,score:0,color:'#ffd367'},armor:{r:11,mass:0,score:0,color:'#8ce9fa'}};
const PROFILES=[['霓虹刺','coral','rush'],['蓝潮','blue','forage'],['暮光','purple','cut'],['绿洲','green','forage'],['琥珀','amber','cut'],['粉曜','pink','rush'],['薄霜','blue','forage'],['星煤','purple','cut']];
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y); const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const diff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const aim=(from,to)=>Math.atan2(to.y-from.y,to.x-from.x);
const near=(a,b,r)=>d2(a,b)<r*r;
const roll=(seed)=>{let x=seed>>>0;const next=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296};next.snapshot=()=>x;return next;};
const size=s=>8+Math.min(9,Math.sqrt(Math.max(0,s.mass-15))*.49);
const targetLength=s=>Math.min(155,Math.floor(10+s.mass*.86));
function snake(id,x,y,a,mass=16,shield=0){
 const [name,color,style]=id?PROFILES[id-1]:['你','mint','human'];
 return {id,name,color,style,x,y,angle:a,desired:a,mass,alive:true,shield,tail:Array.from({length:Math.floor(10+mass*.86)},(_,i)=>({x:x-Math.cos(a)*i*5.8,y:y-Math.sin(a)*i*5.8})),travel:0,think:0,wantsBoost:false,windupUntil:0,aiDashUntil:0,aiReadyAt:0,returnAt:0};
}
function pellet(x,y,kind='spark'){const tint=Math.abs(Math.floor(x*13+y*17))%6;return {x,y,kind,...FOOD[kind],tint}}
function stream(s){
 const p=s.snakes[0], cx=Math.floor(p.x/CHUNK), cy=Math.floor(p.y/CHUNK), key=cx+','+cy;
 if(key===s.chunkKey)return; s.chunkKey=key;
 for(const [k,v] of s.chunks)if(Math.abs(v.x-cx)>2||Math.abs(v.y-cy)>2)s.chunks.delete(k);
 for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++){
  const k=x+','+y;if(s.chunks.has(k))continue;
  const r=roll(s.seed^Math.imul(x,24904141)^Math.imul(y,148817257));const f=[];
  for(let i=0;i<8;i++){const a=12+r()*(CHUNK-24),b=12+r()*(CHUNK-24),type=r(),pt=pellet(x*CHUNK+a,y*CHUNK+b,type>.93?'crystal':type>.74?'berry':'spark');if(!s.spent.has(k+':'+i)){pt.id=k+':'+i;f.push(pt)}}
  if(r()<.16&&!s.spent.has(k+':coin')){const coin=pellet(x*CHUNK+32+r()*(CHUNK-64),y*CHUNK+32+r()*(CHUNK-64),'coin');coin.id=k+':coin';f.push(coin)}
  if(s.armorRules){const ar=roll(s.seed^Math.imul(x,639301)^Math.imul(y,194329)^0xa7c615f1);if(ar()<.035&&!s.spent.has(k+':armor')){const item=pellet(x*CHUNK+32+ar()*(CHUNK-64),y*CHUNK+32+ar()*(CHUNK-64),'armor');item.id=k+':armor';f.push(item)}}
  s.chunks.set(k,{x,y,f});
 }
}
function recruit(s,id,initial=false){
 const p=s.snakes[0], r=s.r;let a=0,rad=0,loc={};
 for(let i=0;i<10;i++){a=initial?(id*2.39996):r()*TAU;rad=(initial?135:335)+r()*(initial?160:170);loc={x:p.x+Math.cos(a)*rad,y:p.y+Math.sin(a)*rad};
 if(!s.snakes.some(q=>q?.alive&&(near(q,loc,78)||q.tail.some(v=>near(v,loc,35)))))break;
 }
 s.snakes[id]=snake(id,loc.x,loc.y,a+Math.PI+.6,19+r()*32,1.2);
}
function create({seed=Math.floor(Math.random()*0xffffffff),ai=8,armor=false,escape=false,combat=false,movement=false}={}){
 const s={seed,r:roll(seed),t:0,snakes:[snake(0,0,0,-Math.PI/2,16,1.2)],chunks:new Map(),spent:new Map(),chunkKey:null,drops:[],score:0,eaten:0,coins:0,kos:0,ended:false,killer:null,dashUntil:0,dashReadyAt:0,phaseUntil:0,phaseReadyAt:0,ai:Math.max(0,Math.min(8,ai))};
 if(movement)Object.assign(s,{movementRules:'hold-v1',holdBoost:false});
 if(combat)Object.assign(s,{combatRules:'combat-v2',headContacts:[]});
 if(armor)Object.assign(s,{armorRules:'armor-v1',armorUntil:0,armorHitAt:-10,armorFlashUntil:0});
 if(escape)Object.assign(s,{escapeRules:'escape-v1',escapeBody:null,escapeExitBody:null,escapeExitUntil:0});
 for(let i=1;i<=s.ai;i++)recruit(s,i,true);stream(s);
 s.drops.push(pellet(0,-35),pellet(8,-64),pellet(23,-91,'berry'),pellet(45,-119),pellet(68,-148,'crystal'),pellet(-48,-158,'coin'));
 return s;
}
function tactic(s,q,foods){
 const p=s.snakes[0];let best=Infinity,obj=null,mode=q.style;
 if(mode!=='forage'&&near(p,q,194)&&p.alive&&p.shield<=0){
  const lead=mode==='cut'?115:53;obj={x:p.x+Math.cos(p.angle)*lead,y:p.y+Math.sin(p.angle)*lead};
 }else{
  for(const f of foods){if(f.kind==='coin'||f.kind==='armor')continue;const dist=d2(f,q);if(dist>100000)continue;const off=Math.abs(diff(aim(q,f),q.angle));const priority=dist*(1+off*.48)/(f.kind==='crystal'?2.6:f.kind==='drop'?2.3:f.kind==='berry'?1.6:1);if(priority<best){best=priority;obj=f}}
 }
 const wanted=obj?aim(q,obj):aim(q,p)+Math.sin(s.t+q.id)*.65;
 let value=Infinity,choice=wanted;
 for(const a of [wanted,q.angle,q.angle+.55,q.angle-.55,q.angle+1,q.angle-1,q.angle+1.6,q.angle-1.6]){
  let minGap=200;
  for(const d of [24,49]){const v={x:q.x+Math.cos(a)*d,y:q.y+Math.sin(a)*d};
   for(const k of s.snakes)if(k.alive&&k!==q&&k.shield===0&&!(k===p&&s.t<s.phaseUntil)&&(s.combatRules||near(v,k,240))){
    minGap=Math.min(minGap,len(v,k)-size(k)*1.3);
    if(s.combatRules){for(let i=1;i<k.tail.length;i++)minGap=Math.min(minGap,Math.sqrt(pointSeg(v,k.tail[i-1],k.tail[i]))-size(k));}else{for(let i=3;i<k.tail.length;i+=3)minGap=Math.min(minGap,len(v,k.tail[i])-size(k));}
   }
  }
  const cost=Math.abs(diff(a,wanted))+(minGap<19?(19-minGap)*(mode==='forage'?.16:.115):0)+Math.abs(diff(a,q.angle))*.18;
  if(cost<value){value=cost;choice=a;}
 }
 q.desired=choice;q.wantsBoost=mode!=='forage'&&!!obj&&near(p,q,148)&&Math.abs(diff(choice,q.angle))<.34&&value<.85;
}
function dash(s,paid=false,balance=0){
 if(s.ended||!s.snakes[0].alive)return false;
 if(paid){
  if(balance<DASH.price)return false;
  s.phaseUntil=s.t+DASH.phaseDuration;s.phaseReadyAt=0;if(s.escapeRules){s.escapeBody=null;s.escapeExitBody=null;s.escapeExitUntil=0;}return true;
 }
 if(s.movementRules)return false;
 if(s.t<s.phaseUntil||s.t<s.dashReadyAt||s.t<s.dashUntil)return false;
 s.dashReadyAt=s.t+DASH.cooldown;s.dashUntil=s.t+DASH.duration;return true;
}
function aiSprint(q,t){
 if(q.windupUntil>0&&t>=q.windupUntil){
  q.windupUntil=0;q.aiDashUntil=t+DASH.aiDuration;return;
 }
 if(q.wantsBoost&&q.windupUntil===0&&t>=q.aiReadyAt&&q.mass>17){
  q.windupUntil=t+DASH.aiWindup;q.aiReadyAt=t+DASH.aiCooldown;
 }
}
function move(q,dt,t,dashUntil,paidSpeed=false,held=false,movement=false){
 const holding=!q.id&&movement&&held&&!paidSpeed&&q.mass>DASH.holdFloor;
 const boost=q.id?t<q.aiDashUntil&&q.mass>17:t<dashUntil||holding;
 if(holding)q.mass=Math.max(DASH.holdFloor,q.mass-DASH.holdCost*dt);
 if(boost&&q.id)q.mass=Math.max(16,q.mass-1.6*dt);
 const d=diff(q.desired,q.angle), limit=(boost?(q.id?4.25:5.45):5.9)*dt;
 q.angle+=Math.max(-limit,Math.min(limit,d));
 const base=(q.id?90:106)-Math.min(14,(movement&&!q.id?Math.max(0,q.mass-16):q.mass-16)*.15);
 const speed=base+(boost?(q.id?72:base*((paidSpeed?DASH.escapeFactor:DASH.factor)-1)):0),amt=speed*dt;
 q.x+=Math.cos(q.angle)*amt;q.y+=Math.sin(q.angle)*amt;q.travel+=amt;
 if(q.travel>=5.7){q.travel-=5.7;q.tail.unshift({x:q.x,y:q.y});if(q.tail.length>targetLength(q))q.tail.length=targetLength(q)}
 q.shield=Math.max(0,q.shield-dt);
}
function pointSeg(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,n=dx*dx+dy*dy;
 const u=n?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/n)):0;
 return (p.x-a.x-u*dx)**2+(p.y-a.y-u*dy)**2;
}
function sweep2(a,b,c,d){
 const ax=b.x-a.x,ay=b.y-a.y,bx=d.x-c.x,by=d.y-c.y,w=ax*by-ay*bx;
 if(Math.abs(w)>1e-8){
  const dx=c.x-a.x,dy=c.y-a.y,u=(dx*by-dy*bx)/w,v=(dx*ay-dy*ax)/w;
  if(u>=0&&u<=1&&v>=0&&v<=1)return 0;
 }
 return Math.min(pointSeg(a,c,d),pointSeg(b,c,d),pointSeg(c,a,b),pointSeg(d,a,b));
}
const nose=q=>({x:q.x+Math.cos(q.angle)*size(q)*.35,y:q.y+Math.sin(q.angle)*size(q)*.35});
function hit(q,k,origin,head){
 const r=size(q)*.71+size(k)*.80,p=origin.get(q),f=head.get(q);
 const tail=k.tail;for(let i=2;i<tail.length;i++)if(pointSeg(f,tail[i-1],tail[i])<=(r+9)**2&&sweep2(p,f,tail[i-1],tail[i])<=r*r)return true;
 return false;
}
// V6: simultaneous swept contacts; no body-size winner and no array-order credit.
function circleTime(a,b,c,r){const x=a.x-c.x,y=a.y-c.y,dx=b.x-a.x,dy=b.y-a.y,A=dx*dx+dy*dy,C=x*x+y*y-r*r;if(C<=0)return 0;if(A<1e-12)return Infinity;const B=2*(x*dx+y*dy),D=B*B-4*A*C;if(D<0)return Infinity;const t=(-B-Math.sqrt(D))/(2*A);return t>=0&&t<=1?t:Infinity;}
function capsuleTime(a,b,c,d,r){let t=Math.min(circleTime(a,b,c,r),circleTime(a,b,d,r));const dx=d.x-c.x,dy=d.y-c.y,L=Math.hypot(dx,dy);if(L<1e-8)return t;const ux=dx/L,uy=dy/L,nx=-uy,ny=ux,vx=b.x-a.x,vy=b.y-a.y,off=(a.x-c.x)*nx+(a.y-c.y)*ny,v=vx*nx+vy*ny;if(pointSeg(a,c,d)<=r*r)return 0;if(Math.abs(v)>1e-10)for(const side of[-r,r]){const z=(side-off)/v,along=(a.x+vx*z-c.x)*ux+(a.y+vy*z-c.y)*uy;if(z>=0&&z<=1&&along>=0&&along<=L)t=Math.min(t,z);}return t;}
function resolveCombat(s,origin,{exitActive=false,exitBodyId=null,protectedPlayer=false}={}){
 const p=s.snakes.find(q=>q.id===0),phase=s.t<s.phaseUntil,eligible=s.snakes.filter(q=>q.alive&&q.shield===0).sort((a,b)=>a.id-b.id),head=new Map(eligible.map(q=>[q,nose(q)])),body=new Map(),armorContacts=[];
 for(const q of eligible)for(const k of eligible){if(k===q||((phase||exitActive)&&k===p)||(q===p&&(phase||(exitActive&&k.id===exitBodyId))))continue;
  let time=Infinity;const r=size(q)*.71+size(k)*.80;for(let i=2;i<k.tail.length;i++)time=Math.min(time,capsuleTime(origin.get(q),head.get(q),k.tail[i-1],k.tail[i],r));
  const prior=body.get(q);if(Number.isFinite(time)&&(!prior||time<prior.time-1e-9||(Math.abs(time-prior.time)<1e-9&&k.id<prior.k.id)))body.set(q,{k,time});
 }
 const dead=new Map([...body].map(([q,v])=>[q,v.k])),heads=[];
 for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++){
  const a=eligible[i],b=eligible[j],a0=origin.get(a),b0=origin.get(b),a1=head.get(a),b1=head.get(b),r=(size(a)+size(b))*.72;
  const time=circleTime({x:a0.x-b0.x,y:a0.y-b0.y},{x:a1.x-b1.x,y:a1.y-b1.y},{x:0,y:0},r);
  // An earlier body death wins; true simultaneous heads eliminate both symmetrically.
  if(!Number.isFinite(time)||(body.get(a)?.time??Infinity)<=time+1e-9||(body.get(b)?.time??Infinity)<=time+1e-9)continue;
  heads.push({a,b,time});
 }
 const bumps=[];for(const {a,b,time}of heads.sort((x,y)=>x.time-y.time||x.a.id-y.a.id||x.b.id-y.b.id)){
  // Any genuine body hit in this sample retains priority, including a third snake.
  if(body.has(a)||body.has(b))continue;
  const a0=origin.get(a),b0=origin.get(b),a1=head.get(a),b1=head.get(b);let nx=(a0.x+(a1.x-a0.x)*time)-(b0.x+(b1.x-b0.x)*time),ny=(a0.y+(a1.y-a0.y)*time)-(b0.y+(b1.y-b0.y)*time),L=Math.hypot(nx,ny);if(L<1e-8){nx=a0.x-b0.x;ny=a0.y-b0.y;L=Math.hypot(nx,ny);}if(L<1e-8){nx=a.id<b.id?-1:1;ny=0;L=1;}bumps.push({a,b,nx:nx/L,ny:ny/L});
 }

 return{dead:new Map([...dead].sort(([a],[b])=>a.id-b.id)),armorContacts,bumps};
}
function separateHeads(s,bumps,events){
 const retained=new Set((s.headContacts||[]).filter(key=>{const [a,b]=key.split(':').map(Number),x=s.snakes.find(q=>q.id===a&&q.alive),y=s.snakes.find(q=>q.id===b&&q.alive);return x&&y&&len(nose(x),nose(y))<=(size(x)+size(y))*.72+3;}));
 // Accumulate corrections from the same sample, then apply together.
 const corrections=new Map();for(const {a,b,nx,ny}of bumps){const r=(size(a)+size(b))*.72,A=nose(a),B=nose(b),push=Math.max(0,(r+.5-((A.x-B.x)*nx+(A.y-B.y)*ny)))/2;
  for(const[q,k,sign]of[[a,b,1],[b,a,-1]]){let v=corrections.get(q);if(!v){v={dx:0,dy:0,nx:0,ny:0};corrections.set(q,v);}v.dx+=nx*push*sign;v.dy+=ny*push*sign;v.nx+=nx*sign;v.ny+=ny*sign;}
  const key=a.id+':'+b.id;if(!retained.has(key)){retained.add(key);events.push({type:'head-bump',a:a.id,b:b.id,x:(a.x+b.x)/2,y:(a.y+b.y)/2});}
 }
 for(const[q,v]of corrections){q.x+=v.dx;q.y+=v.dy;const dot=Math.cos(q.angle)*v.nx+Math.sin(q.angle)*v.ny,n=v.nx*v.nx+v.ny*v.ny;if(dot<0&&n>1e-9){q.angle=Math.atan2(Math.sin(q.angle)-2*dot*v.ny/n,Math.cos(q.angle)-2*dot*v.nx/n);q.desired=q.angle;}}
 s.headContacts=[...retained].sort();
}
function attractRemains(s,dt,events){
 const collectors=s.snakes.filter(q=>q.alive).sort((a,b)=>a.id-b.id);
 for(const f of s.drops){if(f.used||f.kind!=='drop'||!Number.isInteger(f.sourceSnake))continue;let q=null,gap=64*64;
  for(const candidate of collectors){const n=nose(candidate),d=d2(n,f);if(d<gap){q=candidate;gap=d;}}if(!q){delete f.magnetTo;continue;}
  const n=nose(q),dist=Math.sqrt(gap),step=Math.min(dist,220*dt);if(f.magnetTo!==q.id&&q.id===0)events.push({type:'remains-attract',x:f.x,y:f.y});f.magnetTo=q.id;f.lastX=f.x;f.lastY=f.y;if(dist>1e-8){f.x+=(n.x-f.x)*step/dist;f.y+=(n.y-f.y)*step/dist;}
 }
}
// Endpoint body overlap, used only for the first body touched in this phase.
function bodyInfo(p,k){const point=nose(p),radius=size(p)*.71+size(k)*.80;let best=null;for(let i=2;i<k.tail.length;i++){const a=k.tail[i-1],b=k.tail[i],dx=b.x-a.x,dy=b.y-a.y,n=dx*dx+dy*dy,u=n?Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/n)):0,x=a.x+u*dx,y=a.y+u*dy,d=Math.hypot(point.x-x,point.y-y);if(!best||d<best.distance){let nx=point.x-x,ny=point.y-y;if(d<1e-6){nx=-dy;ny=dx;if(Math.hypot(nx,ny)<1e-6){nx=-Math.sin(p.angle);ny=Math.cos(p.angle);}}best={distance:d,radius,angle:Math.atan2(ny,nx)};}}return best;}
function allFood(s){return [...Array.from(s.chunks.values()).flatMap(q=>q.f),...s.drops]}
function step(s,dt,input={}){
 if(s.ended)return [];
 const wasPhase=s.t<s.phaseUntil;dt=Math.max(0,Math.min(.05,dt));s.t+=dt;let events=[],p=s.snakes[0],foods=allFood(s);
 if(Number.isFinite(input.target))p.desired=input.target;stream(s);
 for(let i=1;i<=s.ai;i++){const q=s.snakes[i];
  if((!q.alive&&s.t>=q.returnAt)||(q.alive&&!near(q,p,LIMIT+90))){recruit(s,i);continue}
  if(q.alive && s.t>=q.think){q.think=s.t+(q.style==='forage'?.22:.31)+s.r()*.14;tactic(s,q,foods)}
 }
 let exitActive=false,exitBodyId=null;
 if(s.escapeRules){
  if(wasPhase&&s.t>=s.phaseUntil&&s.escapeBody!==null){const k=s.snakes.find(q=>q.id===s.escapeBody&&q.alive),info=k&&bodyInfo(p,k);if(info&&info.distance<info.radius+1){s.escapeExitBody=k.id;s.escapeExitUntil=s.phaseUntil+DASH.escapeExitDuration;events.push({type:'phase-exit',body:k.id});}}
  if(s.escapeExitBody!==null){const k=s.snakes.find(q=>q.id===s.escapeExitBody&&q.alive),info=k&&bodyInfo(p,k);if(s.t>=s.escapeExitUntil||!info||info.distance>info.radius+1){s.escapeExitBody=null;s.escapeExitUntil=0;}else{exitActive=true;exitBodyId=k.id;p.angle=info.angle;p.desired=info.angle;}}
 }
 const playerBefore=s.armorRules?{x:p.x,y:p.y,angle:p.angle}:null,protectedPlayer=s.armorRules&&s.t<s.armorUntil;const armorContacts=[];
 if(s.movementRules)s.holdBoost=input.boost===true&&s.t>=s.phaseUntil&&!exitActive&&p.mass>DASH.holdFloor;
 const before=s.armorRules?new Map():null;const origin=new Map();
 for(const q of s.snakes)if(q.alive){if(before)before.set(q,{x:q.x,y:q.y,angle:q.angle});origin.set(q,nose(q));if(q.id)aiSprint(q,s.t);move(q,dt,s.t,Math.max(s.dashUntil,s.phaseUntil,!q.id&&exitActive?s.escapeExitUntil:0),!q.id&&s.escapeRules&&(s.t<s.phaseUntil||exitActive),!!s.holdBoost,!!s.movementRules);}
 if(s.escapeRules&&s.t<s.phaseUntil&&s.escapeBody===null){for(const k of s.snakes)if(k!==p&&k.alive&&k.shield===0){const n=bodyInfo(p,k);if(n&&n.distance<=n.radius){s.escapeBody=k.id;break;}}}
 if(exitActive){const k=s.snakes.find(q=>q.id===s.escapeExitBody&&q.alive),n=k&&bodyInfo(p,k);if(!n||n.distance>n.radius+1){s.escapeExitBody=null;s.escapeExitUntil=0;}}
 let dead;if(s.combatRules){const contacts=resolveCombat(s,origin,{exitActive,exitBodyId,protectedPlayer});dead=contacts.dead;armorContacts.push(...contacts.armorContacts);separateHeads(s,contacts.bumps,events);}else{
 dead=new Map();const phase=s.t<s.phaseUntil, eligible=s.snakes.filter(q=>q.alive&&q.shield===0&&!(phase&&q===p)),head=new Map(eligible.map(q=>[q,nose(q)]));
 // Resolve head-to-body first using the same swept rule for both sides.
 for(const q of eligible)for(const k of eligible)if(k!==q&&!(exitActive&&((q===p&&k.id===exitBodyId)||k===p))&&near(k,q,Math.max(targetLength(k),k.tail.length)*6+45)&&hit(q,k,origin,head)){dead.set(q,k);break;}
 // Only genuinely head-on encounters can eliminate both. Body interception wins ties.
 for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++){
  const a=eligible[i],b=eligible[j];if(dead.has(a)||dead.has(b)||!near(a,b,40))continue;
  const r=(size(a)+size(b))*.72;
  if(sweep2(origin.get(a),head.get(a),origin.get(b),head.get(b))<=r*r){if(protectedPlayer&&(a===p||b===p))armorContacts.push(a===p?b:a);else if(exitActive&&(a===p||b===p)){dead.set(p,a===p?b:a);}else{dead.set(a,b);dead.set(b,a);}}
 }
 }
 if(protectedPlayer&&(dead.has(p)||armorContacts.length)){
  const k=dead.get(p)||armorContacts[0];dead.delete(p);
  // Stop at the previous side of contact, then deflect away. Never phase through.
  let point=k,distance=d2(playerBefore,k);for(let j=1;j<k.tail.length;j++){const a=k.tail[j-1],b=k.tail[j],dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy,u=den?Math.max(0,Math.min(1,((playerBefore.x-a.x)*dx+(playerBefore.y-a.y)*dy)/den)):0,v={x:a.x+u*dx,y:a.y+u*dy},n=d2(playerBefore,v);if(n<distance){point=v;distance=n;}}
  let nx=playerBefore.x-point.x,ny=playerBefore.y-point.y;if(Math.hypot(nx,ny)<.001){nx=-Math.cos(playerBefore.angle);ny=-Math.sin(playerBefore.angle);}
  p.x=playerBefore.x;p.y=playerBefore.y;p.angle=Math.atan2(ny,nx);p.desired=p.angle;for(const other of armorContacts){const prev=before.get(other);other.x=prev.x;other.y=prev.y;other.angle=Math.atan2(prev.y-playerBefore.y,prev.x-playerBefore.x);other.desired=other.angle;}s.armorFlashUntil=s.t+.16;
  if(s.t-s.armorHitAt>=.18){s.armorHitAt=s.t;events.push({type:'armor-block',x:p.x,y:p.y});}
 }
 for(const [q,k] of dead){
   q.alive=false;q.returnAt=s.t+2.1+s.r()*2;
   for(let i=1;i<q.tail.length;i+=4){const v=q.tail[i];const f=pellet(v.x+(s.r()-.5)*14,v.y+(s.r()-.5)*14,'drop');if(s.combatRules){f.sourceSnake=q.id;f.sourceKiller=k.id;}s.drops.push(f)}
   if(q===p){s.ended=true;s.killer=k.name;events.push({type:'death',who:k.name})}
   else if(k===p&&!dead.has(p)){s.kos++;s.score+=75;events.push({type:'ko',who:q.name,x:q.x,y:q.y,trail:q.tail.filter((_,i)=>i%4===1).slice(0,12).map(v=>({x:v.x,y:v.y}))})}
 }
 if(s.ended)return events;
 if(s.combatRules)attractRemains(s,dt,events);
 foods=allFood(s);
 for(const q of s.snakes)if(q.alive){
  for(const f of foods){if(f.used||(s.combatRules&&f.kind==='drop'&&Number.isInteger(f.magnetTo)&&f.magnetTo!==q.id)||(q.id&&(f.kind==='coin'||f.kind==='armor'))||!near(q,f,size(q)+f.r*.85))continue;
   f.used=true;q.mass+=f.mass;if(f.mass)q.tail.push({...q.tail.at(-1)});
   if(q===p){if(f.kind==='armor'){if(s.armorRules){s.armorUntil=s.t+10;events.push({type:'armor',x:f.x,y:f.y});}}else if(f.kind==='coin'){s.coins++;events.push({type:'coin',n:1,x:f.x,y:f.y,pickupId:f.id||'initial-coin'});}else{s.score+=f.score;s.eaten++;events.push({type:'eat',kind:f.kind,tint:f.tint,x:f.x,y:f.y,...(s.combatRules&&f.kind==='drop'&&Number.isInteger(f.sourceSnake)?{remains:true,sourceSnake:f.sourceSnake}:{} )})}}
   if(f.id)s.spent.set(f.id,s.t);
  }
 }
 for(const q of s.chunks.values())q.f=q.f.filter(f=>!f.used);
 s.drops=s.drops.filter(f=>!f.used&&near(f,p,LIMIT)).slice(-180);
 while(s.spent.size>2300)s.spent.delete(s.spent.keys().next().value);
 return events;
}
g.SnakeAuthorityEngine={restore(raw){const s={...raw,r:roll(raw.rng),chunks:new Map(raw.chunks),spent:new Map(raw.spent)};delete s.rng;return s;},snapshot(s){const {r,chunks,spent,...raw}=s;return {...raw,rng:r.snapshot(),chunks:[...chunks],spent:[...spent]};},create,step,stream,allFood,pellet,snake,size,FOOD,DASH,dash,aiSprint,sweep2,aim,diff,resolveCombat,capsuleTime};
})(globalThis);
