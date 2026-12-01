(function(g){
'use strict';
// Visual profiles only: collision, movement and rewards stay in engine.js.
const coat=(label,dark,base,light,head,pattern,sheen=.5)=>Object.freeze({label,dark,base,light,head,pattern,sheen});
const ai=Object.freeze([
 coat('霓虹刺','#61364e','#f66c64','#ffe1ae','wedge','slash',.85),
 coat('蓝潮','#1b4a72','#51b8ec','#c1fcfa','fins','ripple',.89),
 coat('暮光','#492d6c','#a273ee','#f5d5ff','horn','diamond',.71),
 coat('绿洲','#35574d','#85c96b','#efffb3','leaf','leaf',.49),
 coat('琥珀','#794c26','#f0ad58','#fff2bf','armor','bands',.94),
 coat('粉曜','#693658','#ea7ca9','#ffdce6','round','freckle',.68),
 coat('薄霜','#2a5872','#91d0ec','#f1fbff','ice','ice',.92),
 coat('星煤','#32304f','#656083','#ffebad','mask','constellation',.69)
]);
const hero=Object.freeze([
 coat('初生','#155d68','#4bdbb4','#ddfff0','sprout','seed',.53),
 coat('明纹','#11656d','#2acbad','#c1ffe0','crest','bands',.72),
 coat('晶脊','#214f7b','#36beb6','#c7ffec','crystal','diamond',.92),
 coat('极光','#354971','#63cfbc','#fff5b8','aurora','aurora',1)
]);
const limits=Object.freeze([0,25,43,68]);
function stage(m){let i=0;for(let j=1;j<limits.length;j++)if(m>=limits[j])i=j;return i}
function get(id,m){return id===0?hero[stage(m)]:ai[id-1]??ai[0]}
function shape(ctx,pp,fill,stroke,line){ctx.beginPath();pp.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}}
function ellipse(ctx,x,y,a,b,fill,angle=0){ctx.beginPath();ctx.ellipse(x,y,a,b,angle,0,6.2832);ctx.fillStyle=fill;ctx.fill()}
function segment(ctx,r,skin,i){
 const light=skin.light,dark=skin.dark,fade=light+'c0', thin=dark+'91';
 const poly=(a,c)=>shape(ctx,a.map(([x,y])=>[x*r,y*r]),c);
 const dot=(x,y,a,b,c)=>ellipse(ctx,x*r,y*r,a*r,b*r,c);
 switch(skin.pattern){
  case 'slash':poly([[-.48,-.63],[-.10,-.64],[.39,.24],[.32,.61],[-.06,.30]],fade);break;
  case 'ripple':ctx.strokeStyle=fade;ctx.lineWidth=r*.16;ctx.beginPath();ctx.moveTo(-r*.53,-r*.53);ctx.quadraticCurveTo(r*.78,-r*.16,-r*.36,r*.50);ctx.stroke();break;
  case 'diamond':poly([[-.55,0],[0,-.57],[.56,0],[0,.57]],thin);poly([[-.30,0],[0,-.38],[.32,0],[0,.30]],fade);break;
  case 'leaf':ellipse(ctx,0,-r*.19,r*.51,r*.24,fade,-.49);ellipse(ctx,r*.12,r*.24,r*.39,r*.17,thin,.45);break;
  case 'bands':poly([[-.51,-.62],[.06,-.64],[.40,-.22],[.40,.31],[.05,.61],[-.43,.57],[-.02,.1]],fade);break;
  case 'freckle':dot(-.31,-.39,.22,.22,fade);dot(.26,.18,.25,.25,fade);dot(-.38,.33,.12,.12,thin);break;
  case 'ice':poly([[-.6,-.34],[.44,-.65],[.61,.23],[-.23,.57]],fade);poly([[.1,-.28],[.60,.23],[-.23,.57]],thin);break;
  case 'constellation':dot(-.43,-.34,.16,.16,fade);dot(.13,.37,.17,.17,fade);dot(.49,-.28,.12,.12,fade);break;
  case 'aurora':poly([[-.65,0],[-.15,-.62],[.55,-.37],[.43,.46],[-.15,.53]],i%2?fade:'#b5c1f5bf');dot(-.10,-.11,.20,.21,'#fffff3');break;
  default:dot(0,-.12,.30,.35,fade);
 }
}
const outlines={
  wedge:[[-1,-.68],[-.54,-.91],[.51,-.74],[1.22,-.38],[1.37,0],[1.22,.38],[.51,.74],[-.54,.91],[-1,.68]],
  fins:[[-.99,-.47],[-.46,-.79],[.55,-.81],[1.14,-.48],[1.34,0],[1.14,.48],[.55,.81],[-.46,.79],[-.99,.47]],
  horn:[[-.98,-.53],[-.68,-.91],[.42,-.83],[.91,-.61],[1.29,-.34],[1.31,.34],[.91,.61],[.42,.83],[-.68,.91],[-.98,.53]],
  leaf:[[-1.05,0],[-.50,-.88],[.16,-.92],[.95,-.58],[1.35,0],[.95,.58],[.16,.92],[-.50,.88]],
  armor:[[-.95,-.58],[-.49,-.94],[.87,-.86],[1.23,-.49],[1.27,.49],[.87,.86],[-.49,.94],[-.95,.58]],
  ice:[[-1,0],[-.60,-.77],[.48,-.91],[1.29,-.32],[1.29,.32],[.48,.91],[-.60,.77]],
  mask:[[-1.04,-.62],[-.54,-.91],[.50,-.78],[1.21,-.53],[1.29,0],[1.21,.53],[.50,.78],[-.54,.91],[-1.04,.62]],
  crest:[[-1,-.52],[-.68,-.87],[.56,-.90],[1.18,-.56],[1.31,0],[1.18,.56],[.56,.90],[-.68,.87],[-1,.52]],
  crystal:[[-1,0],[-.61,-.80],[.43,-.92],[1.28,-.44],[1.30,.44],[.43,.92],[-.61,.80]],
  aurora:[[-1,-.57],[-.61,-.88],[.39,-.89],[1,-.56],[1.35,0],[1,.56],[.39,.89],[-.61,.88],[-1,.57]]
 };
function face(ctx,r,skin){
 const scale=(arr)=>arr.map(([x,y])=>[x*r,y*r]);
 const mark=(v,c)=>shape(ctx,scale(v),c);
 const part=(v,c)=>shape(ctx,scale(v),c,skin.dark,r*.11);
 const {head,dark,base,light}=skin;
 const blade=(n,tip)=>part([[-.55,n*.23],[-.96,n*.66],[-.64,n*tip],[.22,n*.68]],light);
 if(head==='fins'||head==='aurora'){blade(-1,1.07);blade(1,1.07)}
 if(head==='horn'||head==='crystal'||head==='wedge'||head==='ice'){blade(-1,head==='horn'?1.16:.96);blade(1,head==='horn'?1.16:.96)}
 const grad=ctx.createLinearGradient(0,-r,0,r);
 grad.addColorStop(0,light);grad.addColorStop(.48,base);grad.addColorStop(1,dark);
 if(outlines[head])part(outlines[head],grad);
 else {ellipse(ctx,r*.17,0,r*1.17,r*(head==='round'?.97:.84),dark);ellipse(ctx,r*.17,0,r*1.10,r*(head==='round'?.89:.76),grad)}
 if(head==='mask')mark([[.05,-.68],[.53,-.74],[1.05,-.35],[1.05,.35],[.53,.74],[.05,.68],[-.10,0]],dark);
 if(head==='armor'||head==='ice'||head==='crystal')mark([[-.91,0],[-.50,-.55],[.18,-.42],[.31,0],[.18,.42],[-.50,.55]],light+'c9');
 if(head==='crest'||head==='aurora'||head==='horn')mark([[-.93,0],[-.49,-.43],[.22,0],[-.49,.43]],light+'db');
 if(head==='leaf')mark([[-.86,0],[-.32,-.37],[.22,0],[-.32,.37]],light+'c8');
 const ey=head==='round'?.48:head==='mask'?.45:.46, ex=head==='wedge'?.60:.54, eye=head==='round'?.35:head==='mask'?.28:.29;
 for(const d of [-1,1]){ellipse(ctx,r*ex,r*d*ey,r*eye,r*eye,'#fffbea');ellipse(ctx,r*(ex+.095),r*d*ey,r*eye*.52,r*eye*.58,'#0e2334');ellipse(ctx,r*(ex+.13),r*(d*ey-.05),r*.060,r*.064,'#fff')}
 if(head==='round'){ellipse(ctx,r*.12,r*.64,r*.18,r*.095,'#ffdedb');ellipse(ctx,r*.12,-r*.64,r*.18,r*.095,'#ffdedb')}
 ellipse(ctx,r*1.0,r*.15,r*.066,r*.06,dark);ellipse(ctx,r*1.0,-r*.15,r*.066,r*.06,dark);
}
g.SnakeSkins={get,stage,limits,ai,hero,face,segment};
})(globalThis);
