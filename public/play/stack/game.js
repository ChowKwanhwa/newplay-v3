(()=>{
'use strict';
const $=s=>document.getElementById(s), stage=$('stage'), canvas=$('world'), ctx=canvas.getContext('2d'), game=new PlaiStack.Stack(), H=PlaiStack.H;
let w=360,h=680,dpr=1,scale=1,camera=0,last=0,fx=[],comboUntil=0,reactUntil=0,sky=0,ac=null,best=0,mute=false;
try{best=Math.max(0,Math.floor(+localStorage.getItem('plai-stack-best')||0));mute=localStorage.getItem('plai-stack-sound')==='off';}catch{}
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const thirtyCue=$('stack-thirty-cue');let thirtyCueUntil=0;
const tower=window.NewPlayStackTowerEffects, towerPulse=tower?.createPulse();
const engraving=typeof Image==="function"?new Image():null;
if(engraving)engraving.src='/play/stack/assets/engraving-uv-v1.png';
const colors=[['#aafbf0','#329089','#286962'],['#8cebdc','#318781','#28635f'],['#78d5d4','#266f7b','#1c5363'],['#a7f6e0','#438f85','#326a62'],['#79ddd0','#287c77','#1e5a58']];
const stars=Array.from({length:48},(_,i)=>[(i*29.271%100)/100,(i*19.643%100)/100,.3+i%4*.28]);
const voices=new Set(),coinVoices=new Set();
const noise=i=>((Math.sin(i*12.9898)*43758.5453)%1+1)%1;
function resize(){const r=stage.getBoundingClientRect();w=r.width;h=r.height;dpr=Math.min(2,window.devicePixelRatio||1);scale=Math.max(.27,Math.min(w/414,h/555,1.55));canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
new ResizeObserver(resize).observe(stage);resize();
function point(x,y,z){return [w*.5+(x-y)*.80*scale,h*(game.phase==='ready'?.47:.52)+(x+y)*.39*scale-(z-camera)*scale];}
function poly(points,fill,stroke){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(.6,.75*scale);ctx.stroke();}}
function slab(a,kind='fixed',opacity=1,index=-1,pulse=null,top=false){const {x,y,w:ww,d,z}=a,p=point(x,y,z),q=point(x+ww,y,z),r=point(x+ww,y+d,z),s=point(x,y+d,z),drop=H*scale;const col=colors[Math.max(0,Math.round(z/H))%colors.length];
 ctx.save();ctx.globalAlpha=opacity;
 const under=([px,py])=>[px,py+drop];
 poly([q,r,under(r),under(q)],col[2],'#86ddd72c');poly([r,s,under(s),under(r)],col[1],'#86ddd72c');
 let g=ctx.createLinearGradient(p[0],p[1],r[0],r[1]);g.addColorStop(0,kind==='moving'?'#dcfff5':col[0]);g.addColorStop(1,kind==='moving'?'#6eeedf':col[1]);poly([p,q,r,s],g,index===0?null:kind==='moving'?'#edfff7':'#c8fbdf99');
 if(ww>12&&d>12){poly([p,q,point(x+ww*.41,y+d*.43,z)],'#efffff23');poly([q,r,point(x+ww*.41,y+d*.43,z)],'#006c7c29');poly([r,s,point(x+ww*.41,y+d*.43,z)],'#dcfff212');}
 // The texture uses the base's live back/right/front/left corners. Layers above are
 // painted afterwards, so their opaque top and sides naturally cover the engraving.
 if(index===0){
  if(engraving?.complete&&engraving.naturalWidth===1024&&engraving.naturalHeight===1024)window.PlaiEngraving?.draw(ctx,engraving,[p,q,r,s]);
  ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.lineTo(...r);ctx.lineTo(...s);ctx.closePath();
  ctx.strokeStyle='#c8fbdf99';ctx.lineWidth=Math.max(.6,.75*scale);ctx.stroke();
 }
 if(kind==='moving'){ctx.strokeStyle='#ffffff96';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.lineTo(...r);ctx.stroke();}
 if(ww>17&&d>17){const i=5;poly([point(x+i,y+i,z),point(x+ww-i,y+i,z),point(x+ww-i,y+d-i,z),point(x+i,y+d-i,z)],'#c9fff515','#efffff35');if(kind==='moving'){const c=point(x+ww/2,y+d/2,z);poly([[c[0],c[1]-5*scale],[c[0]+7*scale,c[1]],[c[0],c[1]+5*scale],[c[0]-7*scale,c[1]]],'#f6ffebaa');}}
 if(tower&&index>=0&&pulse){
  const g=tower.faces(p,q,r,s,drop);
  tower.paintLayer(ctx,g,index,pulse);if(top)tower.paintTop(ctx,g,scale,pulse);
 }
 ctx.restore();}
function rock(){const p=[point(-68,-68,-14),point(68,-68,-14),point(68,68,-14),point(-68,68,-14)],a=point(-42,39,-73),b=point(44,-25,-82),c=point(1,2,-121),d=point(76,14,-49);poly([p[1],p[2],d,b],'#184859','#489f9f54');poly([p[2],p[3],a,c,d],'#205563','#489f9f54');poly([a,c,d],'#173f55','#4d9f9f44');poly([p[2],a,p[3]],'#306676','#66bfb868');poly([p[0],p[1],p[2],p[3]],'#54aba1','#ade7cfb0');
 for(let i=0;i<4;i++){const x=-46+i*27,y=68-i*4,q=point(x,y,-19-i*5);poly([[q[0]-4*scale,q[1]],[q[0],q[1]-12*scale],[q[0]+5*scale,q[1]+2*scale],[q[0],q[1]+8*scale]],i%2?'#59a6bc':'#5eccc2','#b5fff385');}}
function backdrop(){const lerp=(a,b)=>a.map((v,i)=>Math.round(v+(b[i]-v)*sky)),rgb=c=>'rgb('+c.join(',')+')';
 const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,rgb(lerp([34,78,120],[11,21,53])));bg.addColorStop(.56,rgb(lerp([80,139,170],[33,55,99])));bg.addColorStop(1,rgb(lerp([144,197,198],[63,103,139])));ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 const x=w*.64,y=h*.33,r=Math.hypot(w,h)*.53,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#d9ffea42');g.addColorStop(.46,'#83dfda22');g.addColorStop(1,'#96deed00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 ctx.save();ctx.globalAlpha=.22+.65*sky;for(const [sx,sy,sr] of stars){ctx.fillStyle=sr>.95?'#c7fffb':'#e6ffff89';ctx.beginPath();ctx.arc(sx*w,sy*h*.85,sr,0,Math.PI*2);ctx.fill();}ctx.restore();
 // Low bands fade into blue haze as the tower rises; no shifting landmarks under reduced motion.
 for(let j=0;j<3;j++){const yy=h*(.67+j*.12),base=w*(j%2?.77:.21);const haze=ctx.createLinearGradient(0,yy-h*.09,0,yy+h*.11);haze.addColorStop(0,'#ddfff455');haze.addColorStop(.6,'#bcf6f22d');haze.addColorStop(1,'#96c9e200');ctx.fillStyle=haze;ctx.save();ctx.globalAlpha=(.94-sky*.7)*(1-j*.12);
 for(let k=0;k<5;k++){ctx.beginPath();ctx.ellipse(base+(k-2)*w*.14,yy-(noise(k+j*7)-.5)*h*.10,w*(.16+noise(k+j*7)*.18),h*(.035+noise(k+8)*.026),-.07,0,Math.PI*2);ctx.fill();}ctx.restore();}
}
function guide(a,m){
 const z=a.z+1, edge=[point(a.x,a.y,z),point(a.x+a.w,a.y,z),point(a.x+a.w,a.y+a.d,z),point(a.x,a.y+a.d,z)];
 ctx.save();ctx.setLineDash([4*scale,4*scale]);ctx.lineWidth=1.4;ctx.strokeStyle='#e9fff0d6';ctx.beginPath();edge.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.stroke();
 const x=a.x+a.w/2,y=a.y+a.d/2;const one=point(x-(m.axis==='x'?70:0),y-(m.axis==='y'?70:0),z),two=point(x+(m.axis==='x'?70:0),y+(m.axis==='y'?70:0),z);ctx.lineWidth=1;ctx.strokeStyle='#c7fff594';ctx.beginPath();ctx.moveTo(...one);ctx.lineTo(...two);ctx.stroke();ctx.restore();
}
function render(dt){if(w<1||h<1)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const top=game.layers.at(-1).z,target=Math.max(0,top-57),skyTarget=Math.min(1,game.score/24);camera=motion.matches?target:camera+(target-camera)*Math.min(1,dt*6.8);sky=motion.matches?skyTarget:sky+(skyTarget-sky)*Math.min(1,dt*2.6);
 backdrop();
 if(camera<190)rock();
 const pulse=towerPulse?.frame(dt,motion.matches),visible=Math.max(0,Math.floor((camera-h*.6/scale)/H));
 if(pulse&&!motion.matches){
  // Settled footprints are nested, so lower-right screen Y decreases monotonically with layer index.
  // Find the lowest fully readable face by actual projection without changing the existing camera.
  let lo=Math.min(visible,pulse.score),hi=pulse.score;
  while(lo<hi){const mid=(lo+hi)>>1,a=game.layers[mid];
   if(point(a.x+a.w,a.y+a.d,a.z)[1]+H*scale>h-12)lo=mid+1;else hi=mid;}
  pulse.visibleBase=lo;
 }
 if(pulse?.form==='mint-rise'&&!pulse.reduced){const a=game.layers[pulse.score];
  if(a){const [x,y]=point(a.x+a.w/2,a.y+a.d/2,a.z);tower.paintThirtyBehind(ctx,pulse,x,y,w,h,scale);}}
 for(let i=visible;i<game.layers.length;i++)slab(game.layers[i],'fixed',1,i,pulse,i===game.layers.length-1);
 if(game.moving){guide(game.layers.at(-1),game.moving);slab(game.moving,'moving');}
 for(const f of fx){f.age+=dt;if(f.kind==='cut'){const z=f.tile.z-330*f.age*f.age;slab({...f.tile,z,x:f.tile.x+f.vx*f.age,y:f.tile.y+f.vy*f.age},'fixed',Math.max(0,1-f.age/.87));}else{
  const p=point(f.tile.x+f.tile.w/2,f.tile.y+f.tile.d/2,f.tile.z),t=f.age/.42;ctx.save();ctx.globalAlpha=Math.max(0,1-t);ctx.strokeStyle='#f4f4b4';ctx.lineWidth=1.55;ctx.beginPath();ctx.ellipse(...p,(18+40*t)*scale,(9+20*t)*scale,0,0,Math.PI*2);ctx.stroke();for(let i=0;i<9;i++){const a=i*2.399,r=(22+56*t)*scale;ctx.fillStyle='#d5fff0';ctx.fillRect(p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r*.5-22*t,1+noise(i)*3,1+noise(i)*3);}ctx.restore();}}
 fx=fx.filter(f=>f.age<(f.kind==='cut'?.87:.42));}
// Fixed-pitch plucks keep phone speakers clear without relying on bass or sharp beeps.
let stackMix=null;
function openSound(){if(mute||document.hidden)return;try{const Class=window.AudioContext||window.webkitAudioContext;if(!Class)return;
 if(!ac||ac.state==='closed'){
  ac=new Class();stackMix=ac.createGain();const master=ac.createGain();master.gain.value=.82;
  let chain=stackMix;
  if(typeof ac.createBiquadFilter==='function'){const filter=ac.createBiquadFilter();filter.type='highpass';filter.frequency.value=265;filter.Q.value=.707;chain.connect(filter);chain=filter;}
  if(typeof ac.createDynamicsCompressor==='function'){const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-15;limiter.knee.value=10;limiter.ratio.value=8;limiter.attack.value=.003;limiter.release.value=.070;chain.connect(limiter);chain=limiter;}
  chain.connect(master);master.connect(ac.destination);
 }
 if(ac.state==='suspended')ac.resume().catch(()=>{});
}catch{}}
const stackNote=(f,len,peak,type='sine',delay=0)=>[f,len,peak,type,delay];
function sound(kind){if(document.hidden||mute||ac?.state!=='running'||!stackMix)return;
 const streak=Math.max(1,game.chain),root=474+Math.min(6,streak-1)*16;
 let notes;
 if(kind==='coin')notes=[stackNote(1046,.079,.122,'triangle'),stackNote(1733,.043,.047),stackNote(1318,.076,.100,'triangle',.056),stackNote(2111,.043,.035,'sine',.056)];
 else if(kind==='miss')notes=[stackNote(388,.097,.125,'triangle'),stackNote(326,.084,.077,'sine',.049)];
 else if(kind==='thirty')notes=motion.matches
  ?[stackNote(523,.085,.084,'triangle'),stackNote(784,.105,.041,'sine',.058)]
  :[stackNote(523,.112,.118,'triangle'),stackNote(659,.126,.082,'sine',.065),stackNote(784,.155,.059,'sine',.13),stackNote(1046,.13,.037,'sine',.195)];
 else if([10,20,35,50].includes(game.score))notes=[stackNote(492,.096,.16,'triangle'),stackNote(620,.104,.107,'sine',.043),stackNote(738,.105,.077,'sine',.085)];
 else if(game.score>=30&&game.score%10===0){
  const motif=[[416,520,624],[466,592,699],[448,566,672],[432,510,648]][Math.round(game.score/10)%4];
  notes=[stackNote(motif[0],.091,.143,'triangle'),stackNote(motif[1],.100,.094,'sine',.047),stackNote(motif[2],.102,.066,'sine',.092)];
 }
 else if(kind==='good')notes=[stackNote(root,.105,.175,'triangle'),stackNote(root*1.5,.092,.083,'sine',.035),...(streak%3===0?[stackNote(root*1.33,.082,.065,'sine',.088)]:[])];
 else if(kind==='trim')notes=[stackNote(362,.064,.127,'triangle'),stackNote(548,.039,.036)];
 else notes=[stackNote(422,.088,.175,'triangle'),stackNote(633,.054,.045)];
 // Silently drop surplus voices on rapid input; never postpone an old cue.
 try{for(const [f,d,peak,type,delay] of notes){if(voices.size>=6)break;
  const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+.004+delay;
  o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(stackMix);voices.add(o);if(kind==='coin')coinVoices.add(o);o.onended=()=>{voices.delete(o);coinVoices.delete(o);try{o.disconnect();g.disconnect();}catch{}};o.start(t);o.stop(t+d+.008);
 }}catch{}
}
const fmt=n=>String(n).padStart(2,'0');
function hud(){stage.dataset.phase=game.phase;$('score').textContent=fmt(game.score);$('best').textContent=fmt(best);}
function stopCoinAudio(){for(const o of coinVoices){try{o.stop();o.disconnect();}catch{}voices.delete(o);}coinVoices.clear();}
function stopAudio(){for(const o of voices){try{o.stop();o.disconnect();}catch{}}voices.clear();coinVoices.clear();if(ac?.state==='running')ac.suspend().catch(()=>{});}
function audioButton(){$('sound').setAttribute('aria-pressed',String(!mute));$('sound').setAttribute('aria-label',mute?'开启音效':'关闭音效');}
$('sound').addEventListener('click',()=>{mute=!mute;audioButton();try{localStorage.setItem('plai-stack-sound',mute?'off':'on');}catch{}if(mute)stopAudio();else openSound();});
function setThirtyCue(score,celebrate=false){
 if(!thirtyCue)return;
 const left=30-score,text=celebrate?'30 层 · 点亮星空':left===1||left===2?'距 30 层还差 '+left+' 层':'';
 thirtyCueUntil=celebrate?performance.now()+1380:0;
 thirtyCue.textContent=text;thirtyCue.hidden=!text;
 if(text)thirtyCue.dataset.kind=celebrate?'hit':'next';
}
function begin(){setThirtyCue(0);game.reset();game.start();last=0;elapsedUs=0;dropsUs=[];camera=0;sky=0;fx=[];towerPulse?.reset();$('reaction').hidden=true;$('intro').hidden=true;$('result').hidden=true;$('hit').hidden=false;$('hint').hidden=false;$('combo').classList.remove('show');hud();$('live').textContent='开始叠塔';}
let prior=0, elapsedUs=0, dropsUs=[];
const account=()=>window.NewPlayStackMember;
function hit(){if(game.phase!=='play'||account()?.blocked())return;openSound();const m={...game.moving};const result=game.place();if(!result)return;dropsUs.push(elapsedUs||1);elapsedUs=0;const off=result.offcut;if(off&&!motion.matches){const fixed=result.tile||game.layers.at(-1),sign=off[m.axis]<fixed[m.axis]?-1:1;fx.push({age:0,kind:'cut',tile:off,vx:m.axis==='x'?37*sign:0,vy:m.axis==='y'?37*sign:0});}
 if(!result.tile){setThirtyCue(0);sound('miss');stage.dataset.phase='over';$('reaction').hidden=true;$('final').textContent=String(game.score);$('result-text').textContent=game.score>prior?'刷新了你的本机最佳。':'再试一次，把塔叠高一点。';$('result').hidden=false;$('hit').hidden=true;$('hint').hidden=true;$('combo').classList.remove('show');$('live').textContent='本局结束，叠了 '+game.score+' 层';$('retry').focus({preventScroll:true});account()?.finish({score:game.score,dropsUs:[...dropsUs]});return;}
 const milestone=towerPulse?.settled(game.score), thirty=game.score===30;
 if(thirty&&milestone)setThirtyCue(30,true);
 else if((game.score===28||game.score===29)&&!thirtyCueUntil)setThirtyCue(game.score);
 if(game.score>best){best=game.score;try{localStorage.setItem('plai-stack-best',String(best));}catch{}}
 if(result.perfect){if(!thirty&&!motion.matches)fx.push({age:0,kind:'ring',tile:result.tile});$('combo').textContent=game.chain>1?'精准连叠 ×'+game.chain:'完美叠合';$('combo').classList.add('show');comboUntil=performance.now()+750;
 if(!thirty&&(game.chain===1||game.chain%3===0)){const r=$('reaction');r.hidden=false;r.dataset.chain=game.chain>=3?'high':'first';reactUntil=performance.now()+720;}if(!thirty)sound('good');}else{$('combo').classList.remove('show');if(!thirty)sound(Math.min(off?.w??0,off?.d??0)<=11?'land':'trim');}
 if(thirty&&milestone)sound('thirty');
 account()?.layer(game.score,{dropsUs,point:point(result.tile.x+result.tile.w/2,result.tile.y+result.tile.d/2,result.tile.z)});if(game.score>=3)$('hint').hidden=true;$('live').textContent=thirty&&milestone?'30 层达成，点亮星空':game.score+' 层'+(result.perfect?'，完美叠合':'');hud();}
let starting=false;
const start=()=>{
 if(starting)return;
 starting=true;prior=best;openSound(); // Still in the genuine tap, before any network wait.
 const control=$(game.phase==='over'?'retry':'start'),label=control.textContent;
 control.disabled=true;control.setAttribute('aria-busy','true');control.textContent='正在准备…';
 function go(){
  control.disabled=false;control.setAttribute('aria-busy','false');control.textContent=label;
  starting=false;begin();
 }
 const ready=account()?.begin();
 if(ready)Promise.resolve(ready).then(go,go);else go();
};
$('start').addEventListener('click',start);$('retry').addEventListener('click',start);$('hit').addEventListener('click',hit);
stage.addEventListener('click',e=>{if(game.phase==='over'&&!e.target?.closest('#hit,button,a,input')&&!account()?.blocked())start();});
window.addEventListener('keydown',e=>{if(e.code!=='Space'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;if(game.phase!=='play'||e.target?.closest('button'))return;e.preventDefault();hit();});
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){stopAudio();towerPulse?.cancelThirty();if(thirtyCueUntil)setThirtyCue(0);}});
function frame(now){const dt=last?Math.min(.04,(now-last)/1000):0;last=now;if(!document.hidden){if(game.phase==='play'&&!account()?.blocked()){elapsedUs+=Math.round(dt*1e6);game.moving.t=0;game.tick(elapsedUs/1e6);}if(now>comboUntil)$('combo').classList.remove('show');if(now>reactUntil)$('reaction').hidden=true;if(thirtyCueUntil&&now>=thirtyCueUntil)setThirtyCue(0);render(dt);}requestAnimationFrame(frame);}
window.NewPlayStackGameEffects=Object.freeze({coinArrival:()=>sound('coin'),cancelCoinArrival:stopCoinAudio});
hud();audioButton();requestAnimationFrame(frame);
})();
