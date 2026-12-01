/* Original miniature illustrations inspired by cited civic landmarks; no literal scale replicas.
   Scenery sits outside the marked square landing deck and is never a landing surface. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PlaiNeighborhood=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const catalog={twin:{name:'双子塔 · 灵感微缩',city:'马来西亚 · 吉隆坡',welcome:'欢迎来到吉隆坡 · 双塔之间，遇见新风景',colors:['#dce7e6','#a5babc','#829da3']},store:{name:'街角便利店',city:'日常街区',colors:['#edf2dc','#9dbfa5','#729782']},factory:{name:'创意厂房',city:'日常街区',colors:['#e7d8c9','#bd9c8e','#967d74']},cafe:{name:'社区咖啡亭',city:'日常街区',colors:['#f4e4ce','#c1ac89','#9b9275']},garden:{name:'花园露台',city:'日常街区',colors:['#dcebd4','#a4c09d','#809e7f']},patuxay:{welcome:'路过拱门广场，慢一点也很好',name:'拱门广场 · 灵感微缩',city:'日常街区',colors:['#eae3ca','#c5b997','#aaa27e']},station:{welcome:'欢迎来到曼谷 · 从华南蓬，继续出发',name:'华南蓬车站 · 灵感微缩',city:'泰国 · 曼谷',colors:['#e8e3d5','#b1b8b5','#879b98']},post:{welcome:'欢迎来到胡志明市 · 把好心情寄给远方',name:'中央邮局 · 灵感微缩',city:'越南 · 胡志明市',colors:['#f7e5ad','#d1b479','#a8966b']},market:{welcome:'欢迎来到金边 · 中央市场，好逛也好跳',name:'中央市场 · 灵感微缩',city:'柬埔寨 · 金边',colors:['#f7e9b8','#d4bd83','#af9d70']}};
function draw(ctx,p,project,scale,layer){const info=catalog[p.theme];if(!info&&layer!=='deck')return;const half=p.size/2,top=p.height;
 const point=(x,y,z)=>project(p.x+x,p.y+y,z),poly=(pts,color)=>{ctx.beginPath();pts.forEach((a,i)=>{const q=point(...a);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);});ctx.closePath();ctx.fillStyle=color;ctx.fill();};
 function box(x,y,w,d,h,z,c){const a=[x-w/2,y-d/2,z+h],b=[x+w/2,y-d/2,z+h],cc=[x+w/2,y+d/2,z+h],dd=[x-w/2,y+d/2,z+h];poly([dd,cc,[x+w/2,y+d/2,z],[x-w/2,y+d/2,z]],c[2]);poly([b,cc,[x+w/2,y+d/2,z],[x+w/2,y-d/2,z]],c[1]);poly([a,b,cc,dd],c[0]);}
 function front(x,y,z,w,h,color){poly([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y,z+h],[x-w/2,y,z+h]],color);}
 function window(x,y,z,w,h){front(x,y,z,w+2,h+2,'#f8f1d8');front(x,y+.1,z+1,w,h,'#628888');}
 function sphere(x,y,z,r,color){const q=point(x,y,z);ctx.beginPath();ctx.arc(q.x,q.y,r*scale,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
 function tree(x,y,z){box(x,y,3,3,13,z,['#ae9980','#a08c75','#887c68']);sphere(x,y,z+19,9,'#8cb79a');sphere(x-4,y,z+23,6,'#b3d2ab');}
 function arch(x,y,z,w,h,color){const q=point(x,y,z);ctx.save();ctx.translate(q.x,q.y);ctx.transform(.78*scale,.4*scale,0,-scale,0,0);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-w/2,0);ctx.lineTo(w/2,0);ctx.lineTo(w/2,h-w/2);ctx.arc(0,h-w/2,w/2,0,Math.PI);ctx.closePath();ctx.fill();ctx.restore();}
 if(layer==='base'){
  // Rounded lower pedestal; the original square deck remains the entire collision surface.
  const q=point(0,0,top-3),b=point(0,0,0),rx=p.size*.69*scale,ry=p.size*.35*scale;
  ctx.fillStyle=info.colors[2];ctx.beginPath();ctx.ellipse(b.x,b.y,rx,ry,0,0,Math.PI);ctx.lineTo(q.x-rx,q.y);ctx.ellipse(q.x,q.y,rx,ry,0,Math.PI,Math.PI*2);ctx.closePath();ctx.fill();ctx.fillStyle=info.colors[1];ctx.beginPath();ctx.ellipse(q.x,q.y,rx,ry,0,0,Math.PI*2);ctx.fill();
  return;
 }
 if(layer==='facade'){
  if(['store','cafe','factory'].includes(p.theme)){
   const y=half+.1;for(let x=-half+15;x<half-8;x+=22)window(x,y,7,14,Math.max(9,top-20));
   front(0,y+.2,top-11,p.size-8,7,p.theme==='store'?'#5f9b85':p.theme==='factory'?'#a47e70':'#b49469');
   if(p.theme==='store'||p.theme==='cafe'){for(let x=-half+4;x<half-4;x+=12)poly([[x,y,top-5],[x+11,y,top-5],[x+11,y+9,top-9],[x,y+9,top-9]],Math.round((x+half)/12)%2?'#f6e9d1':p.theme==='store'?'#8bb79f':'#b6967d');}
  }return;
 }
 if(layer==='deck'){
  // Draw the actual collision footprint, not a misleading circular landing area.
  const r=half-4,q=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,y])=>point(x,y,top+.5));ctx.beginPath();q.forEach((a,i)=>i?ctx.lineTo(a.x,a.y):ctx.moveTo(a.x,a.y));ctx.closePath();ctx.strokeStyle='#ffffffab';ctx.lineWidth=1;ctx.stroke();
  return;
 }
 // Diagonally rear offset keeps landmark sculpture outside both launch corridors.
 const x=-half-40,y=-half-40,z=3;box(x,y,65,65,8,z,['#e4e7d8','#bbcbb8','#a7bca7']);
 if(p.theme==='twin'){
  for(const dx of [-19,19]){for(let level=0;level<6;level++){const w=22-level*2;box(x+dx,y,w,w,10,z+8+level*10,['#d8e6e6','#9db7bd','#749399']);box(x+dx,y,w+2,w+2,2,z+17+level*10,['#edf3e9','#b7cacc','#91abad']);}box(x+dx,y,4,4,13,z+68,['#dce6df','#acc2bf','#91aaa8']);}box(x,y,30,7,5,z+39,['#e3eeee','#adc6ca','#84a3aa']);
 }else if(p.theme==='patuxay'){
  box(x,y,48,38,39,z+8,['#e1d4b1','#c6b797','#ab9c7d']);arch(x,y+19.2,z+8,23,31,'#657a6c');box(x,y,55,44,5,z+47,['#ece1bf','#d4c5a2','#b9a98b']);
  for(const [dx,dy,h]of[[-19,-14,15],[19,-14,15],[-19,14,15],[19,14,15],[0,0,24]]){box(x+dx,y+dy,10,10,h,z+52,['#dfcba0','#bba57d','#a08d68']);poly([[x+dx-8,y+dy-8,z+52+h],[x+dx+8,y+dy-8,z+52+h],[x+dx,y+dy,z+62+h]],'#d7bf8d');poly([[x+dx+8,y+dy-8,z+52+h],[x+dx+8,y+dy+8,z+52+h],[x+dx,y+dy,z+62+h]],'#b69c74');}
 }else if(p.theme==='station'){
  box(x,y,58,42,24,z+8,['#e1ded5','#babbb1','#999e93']);arch(x,y+21.2,z+12,44,35,'#ece6cf');arch(x,y+21.4,z+13,36,29,'#7e9b9b');for(let a=-12;a<=12;a+=6)front(x+a,y+21.6,z+14,1,23,'#ece9d3');box(x,y-8,58,29,4,z+33,['#acc5c4','#809e9e','#6e8a89']);
  for(const dx of [-24,24]){box(x+dx,y+18,7,8,31,z+8,['#e9e1cb','#c2bbaa','#a3a18f']);}sphere(x,y+21.8,z+33,4,'#f8f0d5');
 }else if(p.theme==='post'){
  box(x,y,62,34,31,z+8,['#f2d28e','#d2ad70','#b49360']);for(let a=-23;a<=23;a+=15)arch(x+a,y+17.2,z+12,9,18,'#688d7d');box(x,y,20,38,9,z+39,['#f8e4ac','#dfc386','#c4a76c']);sphere(x,y+19.2,z+45,5,'#fff2cb');const q=point(x,y+19.3,z+45);ctx.strokeStyle='#8c8b6f';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x,q.y-3*scale);ctx.moveTo(q.x,q.y);ctx.lineTo(q.x+2*scale,q.y+1*scale);ctx.stroke();
 }else if(p.theme==='market'){
  box(x,y,63,19,18,z+8,['#f3d888','#d8ba75','#baa063']);box(x,y,19,63,18,z+8,['#f5df96','#dbc27d','#b6a267']);box(x,y,34,34,22,z+8,['#efcf7b','#d6b96f','#bfa25e']);const q=point(x,y,z+33);ctx.save();ctx.translate(q.x,q.y);ctx.scale(1,.82);ctx.fillStyle='#edce7c';ctx.beginPath();ctx.arc(0,0,23*scale,Math.PI,0);ctx.closePath();ctx.fill();ctx.strokeStyle='#d6b566';ctx.lineWidth=2;ctx.stroke();ctx.restore();for(let a=-25;a<=25;a+=10)window(x+a,y+10,z+10,5,10);
 }else if(p.theme==='factory'){
  box(x,y,51,43,25,z+8,['#d5bca9','#b38d7d','#927667']);for(let a=-18;a<=18;a+=12){poly([[x+a-6,y-21,z+33],[x+a+6,y-21,z+33],[x+a+6,y+21,z+40],[x+a-6,y+21,z+40]],'#97afb0');window(x+a,y+21.2,z+14,7,10);}box(x+19,y-14,7,7,37,z+8,['#c4a48c','#ac8873','#8e745f']);
 }else if(p.theme==='store'||p.theme==='cafe'){
  box(x,y,46,35,24,z+8,['#e9dfc6','#c5b599','#a5987c']);box(x,y,53,42,5,z+32,p.theme==='store'?['#90b9a0','#739d88','#608875']:['#cbb294','#b79c7c','#997f65']);window(x-10,y+18,z+11,13,17);window(x+10,y+18,z+11,13,17);box(x+23,y+23,8,8,5,z+8,['#c4d8ac','#a9c18e','#8ca775']);tree(x-29,y+22,z+8);
 }else{tree(x-18,y-13,z+8);tree(x+16,y+8,z+8);box(x-5,y+25,26,8,7,z+8,['#c9b899','#af9f84','#958e75']);}
}
return{catalog,draw};
});
