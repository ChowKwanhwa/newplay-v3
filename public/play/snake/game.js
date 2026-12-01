(()=>{
'use strict';
const E=SnakeArena,$=id=>document.getElementById(id),arena=$('arena'),canvas=$('game'),ctx=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const palette=['#65ffe3','#ff83b9','#ffd371','#8bc8ff','#ad8bff','#b0f683'];
const skins=SnakeSkins,takedown=SnakeTakedown.create(),authority=window.SnakeAuthority,looks=SnakeLooks.create({onPickup:t=>message(t.name+' · 10秒',900)});let accountRun=false,visualRunId=null,connecting=false,starting=false,connectRAF=0,paidPendingBefore=false;const touchGesture=SnakeTouchEscape.bind(arena,canvas,{trigger:()=>triggerDash(true),canPlay:()=>mode==='play'&&!authority?.view().error&&sheet.hidden&&!document.querySelector('dialog[open]')});
const read=(k,d)=>{try{return localStorage.getItem('plai-snake-v2:'+k)??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('plai-snake-v2:'+k,v)}catch{}};
let boostHeld=new Set(),holdInput,boostPointer=null,boostClickUntil=0,viewScaleAnchor=null,viewOrientation=null;
let spaceTimer=0,spaceDown=false,spaceAt=0,helpSeen=read('first-brief-v06','0')==='1';
let best=+read('best',0)||0,mute=read('mute','0')==='1',bgm=read('bgm','1')==='1',s=E.create({seed:490037,armor:true,escape:true,combat:true,movement:true}),mode='idle',c={x:0,y:0},D={w:0,h:0,scale:1},raf=0,last=0,acc=0,stick=null,direction=-Math.PI/2,puffs=[],noticeTimer=0,noticeKind=null,bodyFX=[],walletTimer=0,evoStage=0,evoAt=-10000;
const icon=new Image();icon.src='/play/snake/assets/coin.svg'; icon.onload=()=>{if(mode!=='play')draw(performance.now())};
let ac,master,noise,effectBus,music,lastSnd=0,sfxIndex=0;
function syncMusic(){if(mode==='play'&&bgm&&!document.hidden)music?.start();else music?.stop()}
function unlock(){if(mute&&!bgm)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;if(ac?.state==='closed'){try{music?.stop()}catch{}ac=null;}if(!ac){ac=new A();ac.addEventListener('statechange',()=>{if(ac.state==='running')syncMusic();});master=ac.createDynamicsCompressor();master.threshold.value=-17;master.ratio.value=5;master.attack.value=.003;master.release.value=.11;master.connect(ac.destination);effectBus=ac.createGain();effectBus.gain.value=mute?0:1;effectBus.connect(master);music=SnakeMusic.make(ac,master);
 noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.14),ac.sampleRate);const b=noise.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;
 }if(ac.state!=='running')ac.resume().then(syncMusic).catch(()=>{});else syncMusic()}catch{}}
function tone(at,f,to,d,gain,type='sine'){const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(to,at+d*.8);a.gain.setValueAtTime(.0001,at);a.gain.exponentialRampToValueAtTime(gain,at+.008);a.gain.exponentialRampToValueAtTime(.0001,at+d);o.connect(a);a.connect(effectBus);o.start(at);o.stop(at+d+.02)}
function tickNoise(at,hz,gain){const n=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();n.buffer=noise;f.type='bandpass';f.frequency.value=hz;f.Q.value=.85;a.gain.setValueAtTime(.0001,at);a.gain.exponentialRampToValueAtTime(gain,at+.006);a.gain.exponentialRampToValueAtTime(.0001,at+.075);n.connect(f);f.connect(a);a.connect(effectBus);n.start(at);n.stop(at+.10)}
function sound(k,tint=0){if(mute||!ac||ac.state!=='running')return;const t=ac.currentTime;
 if(k==='spark'||k==='drop'){if(t-lastSnd<.059)return;lastSnd=t;const hz=[580,655,730,825,880,960][(sfxIndex+++tint)%6];tone(t,hz,hz*.91,.11,.12,'triangle');if(k==='drop')tone(t+.012,hz*1.5,hz*1.42,.17,.055);}
 if(k==='berry'){tone(t,415,322,.17,.13,'triangle');tone(t+.026,740,682,.15,.102);}
 if(k==='crystal'){tickNoise(t,2600,.13);tone(t,235,128,.28,.21,'triangle');tone(t+.007,782,747,.28,.138);tone(t+.016,1510,1460,.23,.066);tone(t+.023,2060,1940,.13,.036);}
 if(k==='coin'){music?.duck();tickNoise(t,2950,.16);tone(t,470,351,.14,.15,'triangle');tone(t+.012,784,771,.25,.18,'triangle');tone(t+.085,1175,1152,.24,.145);tone(t+.17,1568,1538,.32,.16,'triangle');tone(t+.21,2352,2260,.26,.06);}
 if(k==='armor'||k==='armor-block'){tickNoise(t,3200,k==='armor-block'?.085:.055);tone(t,1040,970,.10,.085,'triangle');tone(t+.008,2170,2080,.14,.035);}
 if(k==='bump'){tone(t,520,370,.065,.065,'triangle');tickNoise(t,1900,.025);}
 if(k==='ko'){tone(t,140,62,.25,.21,'triangle');tone(t+.06,470,710,.23,.095);tickNoise(t,1520,.095);}
 if(k==='death'){tone(t,267,192,.23,.10);tone(t+.09,185,90,.29,.11,'triangle');}
 if(k==='phase'){tickNoise(t,1890,.11);tone(t,298,810,.25,.12,'triangle');tone(t+.09,623,1380,.24,.092);tone(t+.22,1108,1735,.22,.068);}
 if(k==='evolve'){tone(t,392,437,.16,.095,'triangle');tone(t+.07,587,615,.19,.097);tone(t+.14,784,827,.23,.11,'triangle');tone(t+.23,1175,1201,.34,.06);}
 if(k==='dash'){tickNoise(t,2470,.13);tone(t,231,680,.19,.12,'triangle');tone(t+.035,420,970,.15,.072);}
 if(k==='start'){tone(t,440,470,.14,.09);tone(t+.085,659,698,.16,.085);}
}
function badge(){const b=$('mute');b.innerHTML='游戏音效 <span>'+(mute?'关闭':'开启')+'</span>';b.setAttribute('aria-pressed',String(!mute));b.setAttribute('aria-label','游戏音效，'+(mute?'已关闭，点击开启':'已开启，点击关闭'));}
$('mute').onclick=()=>{mute=!mute;save('mute',mute?'1':'0');badge();if(effectBus)effectBus.gain.setTargetAtTime(mute?0:1,ac.currentTime,.02);if(!mute)unlock()};
function musicBadge(){const b=$('music');b.innerHTML='背景音乐 <span>'+(bgm?'开启':'关闭')+'</span>';b.setAttribute('aria-pressed',String(bgm));b.setAttribute('aria-label','背景音乐，'+(bgm?'已开启，点击关闭':'已关闭，点击开启'));}
$('music').onclick=()=>{bgm=!bgm;save('bgm',bgm?'1':'0');musicBadge();if(bgm)unlock();else syncMusic()};
let soundReturn=false;const soundPanel=$('soundPanel');$('soundMenu').onclick=()=>{unlock();soundReturn=mode==='play';if(soundReturn)pause();soundPanel.showModal();$('mute').focus();};
function closeSound(){soundPanel.close();$('soundMenu').focus({preventScroll:true});if(soundReturn){soundReturn=false;if(mode==='paused')void start();}}
soundPanel.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...soundPanel.querySelectorAll('button:not([disabled])')],at=items.indexOf(document.activeElement),next=(at+(e.shiftKey?-1:1)+items.length)%items.length;e.preventDefault();items[next].focus();});
$('soundClose').onclick=closeSound;soundPanel.addEventListener('cancel',e=>{e.preventDefault();closeSound();});
function hud(){
 $('collisionRule').textContent=s.combatRules?'撞身出局，撞头弹开。加速抢位，突围穿身。玩家与 AI 同判，不比长短；铠甲独立格挡。':'本局沿用原碰撞规则：撞身出局，普通头碰头双方出局；突围、铠甲沿用本局开局版本。';
 $('freeRule').textContent=holdRules()?'按住闪电或空格普通加速，松开停止；没有冷却，不花 NewCoin，只消耗少量身长。短蛇也能加速，身长不足时先吃食物；不能穿蛇。':'本局沿用原免费加速：点击闪电或单次空格提速65%，每8秒恢复，不能穿蛇。';
 $('score').textContent=s.score;$('best').textContent=best;$('coins').textContent=authority?.view().coins?.balance??'—';
 $('pause').disabled=mode==='idle'||mode==='over';$('pause').textContent=mode==='paused'?'▷':'Ⅱ'; $('pause').setAttribute('aria-label',mode==='paused'?'继续':'暂停');$('pause').title=$('pause').getAttribute('aria-label');
}
const holdRules=()=>s.movementRules==='hold-v1';
function setHold(source,on){if(on&&mode==='play'&&holdRules()){if(!boostHeld.has(source)&&s.snakes[0].mass<=E.DASH.holdFloor)message('先吃些食物补充身长',1100);boostHeld.add(source);}else boostHeld.delete(source);}
function cancelSpace(){holdInput?.reset();boostHeld.clear();boostPointer=null;clearTimeout(spaceTimer);spaceTimer=0;spaceDown=false;spaceAt=0}
function controlsOff(){authority?.cancelWaiting?.();cancelSpace();touchGesture.reset();stick=null;$('stick').hidden=true;$('boost').classList.remove('active')}
function screen(kind,pb=false){mode=kind;syncMusic();const timed=accountRun&&authority?.view().limitReached,paused=kind==='paused';$('overlay').hidden=kind==='play';$('boost').hidden=kind!=='play';$('plusDash').hidden=true;$('hero').hidden=kind!=='idle';const brief=kind==='idle'&&!helpSeen;$('firstBrief').hidden=!brief;$('overlay').classList.toggle('has-brief',brief);
 $('eyebrow').textContent=paused?'PAUSED':kind==='over'?'ROUND COMPLETE':'PLAI SNAKE';$('headline').textContent=paused?'先休息一下':kind==='over'?(timed?'本局已达时限':pb?'刷新最佳！':'本局结束'):'无界竞技场';
 $('hint').textContent=paused?'继续时，战场还在原处。':kind==='over'&&timed?'已确认积分保留，本局未计入排行榜。':kind==='over'?`撞上 ${s.killer??'对手'} · 本局拾币 ${s.coins} 枚`:(matchMedia('(any-pointer:coarse)').matches?'滑动转向 · 按住闪电加速':'方向键转向 · 空格加速');
 $('start').innerHTML=(paused?'继续游戏':kind==='over'?'再玩一局':'开始游戏')+' <b aria-hidden="true">↗</b>';const stats=$('roundStats');stats.hidden=kind!=='over';stats.textContent=kind==='over'?`击杀 ${s.kos} · 存活 ${Math.floor(s.t/60)}:${String(Math.floor(s.t%60)).padStart(2,'0')}`:'';renderOutcome();hud()
}
function renderOutcome(){if(mode!=='over')return;const v=authority?.view();if(v?.settlement?.accepted){if(noticeKind==='recovery'){clearTimeout(noticeTimer);$('notice').textContent='';noticeKind=null;}$('hint').textContent='本局成绩已确认'+(v.receipt?.debit>0?' · 突围 −'+v.receipt.debit+' NewCoin':'，积分已核对。');}else if(v?.localOnly||v?.entryPaused)$('hint').textContent=v.confirmationUnknown?'积分仍待核对，本局后续不计榜或积分。':'本局未计入排行榜，未确认拾币不入账户。';else if(accountRun&&(v?.confirmationUnknown||v?.inFlight||v?.buffered))$('hint').textContent='本局成绩与积分待确认，重连后自动核对。';}
function message(v,ms=1200,kind=null){noticeKind=kind;clearTimeout(noticeTimer);const local=accountRun&&authority?.view().localOnly;if(local&&!/不计榜|未计入|已确认.*扣|已确认.*−/.test(v))v='本局后续不计榜或积分，可继续游戏';$('notice').textContent=v;if(!local)noticeTimer=setTimeout(()=>$('notice').textContent='',ms)}
function wake(){if(!raf)raf=requestAnimationFrame(frame)}
function connection(on){connecting=on;$('start').disabled=on;$('start').setAttribute('aria-busy',String(on));if(on){$('hint').textContent='正在连接本局…';if(!connectRAF){const animate=now=>{connectRAF=0;if(!connecting)return;draw(now);connectRAF=requestAnimationFrame(animate)};connectRAF=requestAnimationFrame(animate);}}else if(connectRAF){cancelAnimationFrame(connectRAF);connectRAF=0;}}
async function start(){
 // Preserve transient user activation on touch devices, before any network await.
 if(starting)return;starting=true;const wasOver=mode==='over';unlock();const warm=authority?.view().prepared;connection(!!authority&&!warm);$('start').disabled=true;
 try{
 if(authority&&!(mode==='paused'&&authority.view().run)){const okay=await authority.prepare();if(!okay||authority.view().error){$('hint').textContent='连接尚未确认，请重试。';message('连接未确认，本局尚未开始',1600);return;}}
 if(authority?.view().active){
  accountRun=true;if(mode!=='paused')window.SnakeRank?.beginAuthority();const paused=mode==='paused';
  const okay=paused&&authority.view().run?await authority.recover():await authority.start(mode==='over');
  if(!okay||!authority.view().run){message(wasOver?'下一局连接未完成，请点再玩一局重试':'暂时无法确认，请点继续恢复本局',2000,wasOver?'next':'recovery');return;}
  controlsOff();if(!paused||noticeKind==='recovery'||noticeKind==='next'){clearTimeout(noticeTimer);$('notice').textContent='';noticeKind=null;}last=performance.now();acc=0;screen(s.ended||authority.view().limitReached?'over':'play');if(!s.ended&&!authority.view().limitReached){if(!paused)sound('start');arena.focus({preventScroll:true});updateDash();wake();}return;
 }
 accountRun=false;
 unlock();if(mode!=='paused'){if(!authority?.view().entryPaused)window.SnakeRank?.begin();s=E.create({armor:true,escape:true,combat:true,movement:true});looks.reset();c={x:0,y:0};direction=-Math.PI/2;puffs=[];bodyFX=[];evoStage=0;evoAt=-10000;takedown.clear();clearTimeout(noticeTimer);$('notice').textContent=''}if(mode==='idle'&&!helpSeen){helpSeen=true;save('first-brief-v06','1')}controlsOff();last=performance.now();acc=0;screen('play');arena.focus({preventScroll:true});sound('start');updateDash();wake()
 }catch{message(wasOver?'下一局连接未完成，请点再玩一局重试':'暂时无法确认，请点继续恢复本局',2000,wasOver?'next':'recovery');renderOutcome();}finally{starting=false;connection(false);}
}

$('start').onclick=start;
function pause(){if(mode==='play'){controlsOff();if(accountRun)void (authority.pause?authority.pause():authority.flush()).catch(()=>{});screen('paused');$('start').focus({preventScroll:true});draw(performance.now())}else if(mode==='paused')start()}
$('pause').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseIfPlaying()});
document.addEventListener('newplay:snake-board-open',pauseIfPlaying);document.addEventListener('newplay:account-open',pauseIfPlaying);
window.addEventListener('blur',()=>{cancelSpace();pauseIfPlaying()});function pauseIfPlaying(){if(mode==='play')pause()}
const keys={arrowup:-Math.PI/2,w:-Math.PI/2,arrowright:0,d:0,arrowdown:Math.PI/2,s:Math.PI/2,arrowleft:Math.PI,a:Math.PI};
const B=$('boost'),extra=$('plusDash'),sheet=$('rulesSheet'),ruleButton=$('openRules'),closeRules=$('closeRules');
function toggleRules(open){
 if(open){if(mode==='play')pause();sheet.hidden=false;$('overlay').inert=true;closeRules.focus({preventScroll:true})}
 else{sheet.hidden=true;$('overlay').inert=false;ruleButton.focus({preventScroll:true})}
}
ruleButton.onclick=()=>toggleRules(true); closeRules.onclick=()=>toggleRules(false);
function triggerDash(paid=false){
 if(mode!=='play')return;unlock();
 if(paid){if(accountRun){if(authority.view().spendAllowed===false){message('账户突围暂不可用，本次未扣币');return;}if(!authority.view().deferredEscape&&authority.view().coins?.available<2){message('NewCoin 不足，本次未扣币');return;}void authority.activate();}else message(authority?.view().authenticated?'本局未启用账户突围，本次未扣币':'登录后可用账户突围，本次未扣币');return;}
 if(accountRun){authority.free();return;}
 if(E.dash(s,false)){unlock();sound('dash');updateDash();}
}
function updateDash(){
 if(holdRules()){extra.hidden=mode!=='play';const live=!!s.holdBoost;B.title='按住普通加速，消耗身长，松开停止';$('boostMark').textContent='↯';B.classList.toggle('active',live);B.classList.remove('cool');B.setAttribute('aria-pressed',String(live));B.setAttribute('aria-label',s.snakes[0].mass>E.DASH.holdFloor?'按住普通加速，松开停止；消耗身长，不花 NewCoin；辅助操作可点按切换':'身长不足，吃食物后可继续普通加速');const enough=accountRun&&authority?.view().spendAllowed&&authority?.view().coins?.available>=2;extra.classList.toggle('low-balance',!enough);extra.setAttribute('aria-label','突围，2 枚 NewCoin'+(!enough?'，当前不可用，点击了解':''));return;}
 if(mode!=='play'){extra.hidden=true;return}
 const span=$('boostMark'),left=Math.max(0,s.dashReadyAt-s.t),live=s.t<s.dashUntil;
 const shown=live?'↯':left>0?String(Math.ceil(left)):'↯';
 if(span.textContent!==shown)span.textContent=shown;
 B.classList.toggle('active',live);B.classList.toggle('cool',left>0&&!live);
 B.style.setProperty('--charge', (1-left/E.DASH.cooldown).toFixed(2));
 const label=live?'正在闪身':left>0?'闪身冷却 '+Math.ceil(left)+' 秒':'免费闪身';
 B.title=label;if(B.getAttribute('aria-label')!==label)B.setAttribute('aria-label',label);
 extra.hidden=false;const enough=accountRun&&authority?.view().spendAllowed&&authority?.view().coins?.available>=2;extra.classList.toggle('low-balance',!enough);extra.setAttribute('aria-label','突围，2 枚 NewCoin'+(!enough?'，当前不可用，点击了解':''));
}
function nativeKeyTarget(target){return target?.closest?.('button,a,input,textarea,select,summary,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="textbox"]')}
function canUseKeys(){return mode==='play'&&sheet.hidden&&!document.hidden&&!document.querySelector('dialog[open]')&&!nativeKeyTarget(document.activeElement)}
document.addEventListener('pointerdown',ev=>{if(ev.pointerType==='touch'&&!arena.contains(ev.target))touchGesture.reset();},true);
document.addEventListener('focusin',ev=>{if(nativeKeyTarget(ev.target)){cancelSpace();touchGesture.reset();}});
holdInput=SnakeBoostInput.create({hold:on=>setHold('space',on),escape:()=>triggerDash(true),canPlay:()=>canUseKeys(),now:()=>performance.now()});
document.addEventListener('keyup',ev=>{if(ev.key===' '||ev.code==='Space'){if(holdRules())holdInput.up(ev);else spaceDown=false;}});
document.addEventListener('keydown',ev=>{if(ev.metaKey||ev.ctrlKey||ev.altKey||document.querySelector('dialog[open]'))return;const k=ev.key.toLowerCase();
 if(!sheet.hidden){if(k==='escape'){ev.preventDefault();toggleRules(false)}else if(k==='tab'){ev.preventDefault();closeRules.focus()}return}
 if(nativeKeyTarget(ev.target))return;
 if((k==='escape'||k==='p')&&!ev.repeat&&(mode==='play'||mode==='paused')){ev.preventDefault();pause();return}
 if(!canUseKeys())return;
 if(Object.hasOwn(keys,k)){ev.preventDefault();direction=keys[k];unlock();}
 else if(k===' '||ev.code==='Space'){
  ev.preventDefault();if(holdRules()){unlock();holdInput.down(ev);return;}if(ev.repeat||spaceDown)return;spaceDown=true;unlock();
  const now=performance.now();
  if(spaceTimer&&now-spaceAt<200){clearTimeout(spaceTimer);spaceTimer=0;spaceAt=0;triggerDash(true);}
  else{
   // An elapsed first tap is a single even if the event loop delayed its timer.
   if(spaceTimer){clearTimeout(spaceTimer);spaceTimer=0;triggerDash();}
   spaceAt=now;spaceTimer=setTimeout(()=>{spaceTimer=0;spaceAt=0;if(canUseKeys())triggerDash();},200);
  }
 }
});
for(const button of [B,extra])button.addEventListener('keydown',ev=>{if(ev.repeat&&(ev.key===' '||ev.key==='Enter'))ev.preventDefault()});
B.addEventListener('pointerdown',ev=>{if(!holdRules()||mode!=='play'||ev.button!==0||ev.isPrimary===false||ev.isTrusted===false)return;ev.preventDefault();cancelSpace();touchGesture.reset();unlock();boostPointer=ev.pointerId;B.setPointerCapture(ev.pointerId);setHold('button-pointer',true);boostClickUntil=performance.now()+600;});
for(const type of['pointerup','pointercancel','lostpointercapture'])B.addEventListener(type,ev=>{if(boostPointer===ev.pointerId){setHold('button-pointer',false);boostPointer=null;boostClickUntil=performance.now()+600;}});
B.addEventListener('keydown',ev=>{if(!holdRules()||mode!=='play'||!sheet.hidden||document.querySelector('dialog[open]')||![' ','Enter'].includes(ev.key))return;ev.preventDefault();if(ev.repeat)return;holdInput.reset();touchGesture.reset();unlock();setHold('button-key',true);boostClickUntil=performance.now()+600;});
B.addEventListener('keyup',ev=>{if(holdRules()&&[' ','Enter'].includes(ev.key)){ev.preventDefault();setHold('button-key',false);boostClickUntil=performance.now()+600;}});
B.addEventListener('blur',()=>{setHold('button-key',false);setHold('assist',false);});
B.onclick=ev=>{if(holdRules()){if(performance.now()>boostClickUntil&&ev.detail===0&&mode==='play'){unlock();setHold('assist',!boostHeld.has('assist'));}return;}triggerDash();arena.focus({preventScroll:true});};extra.onclick=()=>{if(holdRules())holdInput.reset();touchGesture.reset();triggerDash(true);arena.focus({preventScroll:true})};
function local(ev){const f=canvas.getBoundingClientRect();return {x:ev.clientX-f.left,y:ev.clientY-f.top}}
arena.addEventListener('pointerdown',ev=>{
 if(mode!=='play'||ev.target.closest('.dash-controls')||ev.button!==0)return;unlock();if(ev.pointerType==='mouse')return;
 if(stick)return;const p=local(ev);stick={...p,id:ev.pointerId};arena.setPointerCapture(ev.pointerId);
 const st=$('stick');Object.assign(st.style,{left:p.x+'px',top:p.y+'px'});st.style.setProperty('--sx','0px');st.style.setProperty('--sy','0px');st.hidden=false
});
arena.addEventListener('pointermove',ev=>{
 if(mode!=='play')return;const f=local(ev);
 if(ev.pointerType==='mouse'){const p=screenPoint(s.snakes[0]);const dx=f.x-p.x,dy=f.y-p.y;if(Math.hypot(dx,dy)>14)direction=Math.atan2(dy,dx);return}
 if(stick?.id!==ev.pointerId)return;const dx=f.x-stick.x,dy=f.y-stick.y,d=Math.hypot(dx,dy);if(d<7)return;direction=Math.atan2(dy,dx);const n=Math.min(d,17)/d,st=$('stick');st.style.setProperty('--sx',dx*n+'px');st.style.setProperty('--sy',dy*n+'px');
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])arena.addEventListener(name,ev=>{if(stick?.id===ev.pointerId){stick=null;$('stick').hidden=true}});
function screenPoint(p){return {x:(p.x-c.x)*D.scale+D.w/2,y:(p.y-c.y)*D.scale+D.h/2}}
function fly(){
 const sn=s.snakes[0],f=canvas.getBoundingClientRect(),to=$('wallet'),label=$('coins').getBoundingClientRect();
 const p=screenPoint({x:sn.x+Math.cos(sn.angle)*7,y:sn.y+Math.sin(sn.angle)*7});
 function land(){clearTimeout(walletTimer);to.classList.remove('coin-land');void to.offsetWidth;to.classList.add('coin-land');walletTimer=setTimeout(()=>to.classList.remove('coin-land'),510)}
 if(reduced.matches||typeof Element.prototype.animate!=='function'){land();return}
 const im=document.createElement('img');im.className='coin-fly';im.alt='';im.src='/play/snake/assets/coin.svg';
 const x=f.left+p.x-17,y=f.top+p.y-17,dx=label.left+label.width/2-x-17,dy=label.top+label.height/2-y-17;
 im.style.left=x+'px';im.style.top=y+'px';document.body.append(im);
 const key=(x,y,z,a,offset)=>({transform:`translate(${x}px,${y}px) scale(${z}) rotate(${a}deg)`,offset});
 const a=im.animate([key(0,0,.75,-12,0),key(-15,-29,1.34,15,.19),key(dx*.37-18,dy*.52-27,1.13,35,.53),key(dx,dy,.56,0,1)],{duration:790,easing:'cubic-bezier(.31,.21,.39,1)',fill:'both'});
 a.onfinish=()=>{im.remove();land()};a.oncancel=()=>im.remove();setTimeout(()=>im.remove(),1050);
}
function event(ev,now){
 if(ev.type==='head-bump'){if(ev.a===0||ev.b===0){sound('bump');if(!reduced.matches){for(let i=0;i<5;i++)puffs.push({x:ev.x,y:ev.y,t:now,a:i*1.256,v:16,color:'#e7ffff',big:false});}}}if(ev.type==='armor'){message('铠甲 · 10秒',1100);sound('armor');}if(ev.type==='armor-block')sound('armor-block');
 if(ev.type==='eat')sound(ev.kind,ev.tint);
 if(ev.type==='ko'){takedown.add(ev,now);message('击杀 +1',950);sound('ko')}
 if(ev.type==='coin'){message(accountRun?(authority.view().localOnly?'本局拾币，不计账户积分':'NewCoin +1 · 正在确认'):authority?.view().authenticated?'本局金币不入账户，请从新局启用':'登录后从新局累计 NewCoin');sound('coin');hud();fly();if(accountRun)void authority.flush();}
 if((ev.type==='eat'||ev.type==='coin')&&!reduced.matches){const kind=ev.type==='coin'?'coin':ev.kind;const color=kind==='coin'?'#ffd86a':kind==='crystal'?'#ebd2ff':kind==='berry'?'#ffacd9':kind==='drop'?'#ffe59f':palette[ev.tint];bodyFX.push({kind,color,t:now});if(bodyFX.length>7)bodyFX.shift()}
 if((ev.type==='eat'||ev.type==='coin')&&!reduced.matches){
 const big=ev.kind==='crystal'||ev.type!=='eat';for(let n=0;n<(big?15:ev.kind==='berry'?5:3);n++){const a=Math.random()*6.28;puffs.push({x:ev.x,y:ev.y,t:now,a,v:(big?21:10)+Math.random()*(big?37:14),color:ev.type==='ko'||ev.type==='coin'?'#ffdc7b':ev.kind==='spark'?palette[ev.tint]:E.FOOD[ev.kind].color,big})}
 if(puffs.length>132)puffs.splice(0,puffs.length-132);
 }hud();
}
function frame(now){raf=0;if(mode!=='play')return;if(accountRun&&authority.view().busy){last=now;acc=0;draw(now);wake();return;}const dt=Math.max(0,Math.min((now-last)/1000,.06));last=now;acc+=dt;
 while(acc>=1/60){acc-=1/60;const input=accountRun?authority.record(direction,boostHeld.size>0):{target:direction,...(holdRules()?{boost:boostHeld.size>0}:{})};if(!input){acc=0;break;}if(input.paid&&E.dash(s,true,2)){unlock();sound('phase');message('突围',900);}if(input.free&&E.dash(s,false)){unlock();sound('dash');}const wasHold=!!s.holdBoost;const es=E.step(s,1/60,input);if(s.holdBoost&&!wasHold)sound('dash');looks.tick(s);for(const ev of es)event(ev,now);
 const next=skins.stage(s.snakes[0].mass);
 if(next>evoStage){evoStage=next;evoAt=now;sound('evolve');if(!es.some(ev=>ev.type==='coin'))message('进化 · '+skins.hero[next].label,1600);}

  if(s.ended){const pb=s.score>best;if(pb){best=s.score;save('best',best)}controlsOff();screen('over',pb);if(accountRun)authority.finish();else if(!authority?.view().entryPaused)void window.SnakeRank?.finish(s.score);$('start').focus({preventScroll:true});sound('death');draw(now);return}}
 const sn=s.snakes[0], lead=reduced.matches?16:Math.min(48,D.h/D.scale*.20);c.x+=(sn.x+Math.cos(sn.angle)*lead-c.x)*Math.min(dt*8.5,1);c.y+=(sn.y+Math.sin(sn.angle)*lead-c.y)*Math.min(dt*8.5,1);
 if(accountRun)authority.checkpoint();updateDash();draw(now);wake()
}
const hash=(x,y)=>((Math.imul(x,2654435761)^Math.imul(y,2246822519))>>>0);
function disk(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,6.2832);ctx.fill()}
function star(x,y,w,h){ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+w,y);ctx.lineTo(x,y+h);ctx.lineTo(x-w,y);ctx.closePath();ctx.fill()}
const biome=[
 [[159,232,208],[123,205,211],[172,207,241]],
 [[187,208,255],[178,156,231],[230,182,223]],
 [[255,222,174],[246,174,162],[218,166,221]],
 [[177,233,211],[106,187,204],[187,179,242]]
];
function colors(){
 const v=(c.x*.73-c.y*.62)/545+.19,n=Math.floor(v),f=v-n,u=f*f*(3-2*f);
 const a=biome[(n%4+4)%4],b=biome[((n+1)%4+4)%4];
 return a.map((rgb,i)=>'rgb('+rgb.map((z,j)=>Math.round(z*(1-u)+b[i][j]*u)).join(',')+')');
}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight,p=Math.min(2,devicePixelRatio||1);if(!w||!h)return;const mobile=matchMedia('(any-pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<=700,orientation=innerWidth>innerHeight?'landscape':'portrait';if(viewOrientation!==null&&orientation!==viewOrientation)controlsOff();viewOrientation=orientation;if(mobile&&viewScaleAnchor===null)viewScaleAnchor=Math.min(w,Math.min(innerWidth,innerHeight)-28)/422;canvas.width=Math.round(w*p);canvas.height=Math.round(h*p);ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);D={w,h,scale:mobile?viewScaleAnchor:w/422};draw(performance.now())}
window.addEventListener('orientationchange',()=>controlsOff());
function scenery(){
 const {w,h,scale:k}=D;const base=ctx.createLinearGradient(0,0,w,h),palette=colors();
 base.addColorStop(0,palette[0]);base.addColorStop(.58,palette[1]);base.addColorStop(1,palette[2]);ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
 for(let y=Math.floor((c.y-h/k/2)/165)-1;y<=Math.ceil((c.y+h/k/2)/165)+1;y++)for(let x=Math.floor((c.x-w/k/2)/165)-1;x<=Math.ceil((c.x+w/k/2)/165)+1;x++){
  const n=hash(x,y);if(n%3)continue;const p=screenPoint({x:x*165+n%97,y:y*165+(n>>>12)%89}),r=(59+n%74)*k;if(!visible(p.x,p.y,r))continue;
  ctx.fillStyle=n%2?'#fff7f51a':'#69599a12';ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.55,(n%9)*.25,0,6.2832);ctx.fill();
  ctx.strokeStyle='#fffdf92d';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(p.x,p.y,r*.77,r*.41,(n%9)*.25,0,6.2832);ctx.stroke();
 }
 const g=53*k,ox=((w/2-c.x*k)%g+g)%g,oy=((h/2-c.y*k)%g+g)%g;
 ctx.beginPath();for(let x=ox;x<w;x+=g){ctx.moveTo(x,0);ctx.lineTo(x,h)}for(let y=oy;y<h;y+=g){ctx.moveTo(0,y);ctx.lineTo(w,y)}ctx.strokeStyle='#405d7c11';ctx.lineWidth=1;ctx.stroke();
 for(let y=Math.floor((c.y-h/k/2)/48)-1;y<=Math.ceil((c.y+h/k/2)/48);y++)for(let x=Math.floor((c.x-w/k/2)/48)-1;x<=Math.ceil((c.x+w/k/2)/48);x++){
  const n=hash(x,y),p=screenPoint({x:x*48+(n%41),y:y*48+((n>>>12)%41)});
  if(n%13===0){ctx.fillStyle='#fffdf471';star(p.x,p.y,3,3)}else disk(p.x,p.y,n%7===0?1.1:.57,n%7===0?'#fffefa95':'#416c8c42');
 }
}
function visible(x,y,pad=24){return x>-pad&&x<D.w+pad&&y>-pad&&y<D.h+pad}
function food(f,now){
 const {x,y}=screenPoint(f),r=f.r*D.scale;if(!visible(x,y))return;const p=reduced.matches?1:1+.09*Math.sin(now*.005+(f.x+f.y));
 if(f.kind==='armor'){ctx.save();ctx.translate(x,y);ctx.fillStyle='#baf5f4';ctx.strokeStyle='#2e758d';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.83,-r*.65);ctx.lineTo(r*.70,r*.30);ctx.quadraticCurveTo(r*.4,r*.8,0,r*1.05);ctx.quadraticCurveTo(-r*.4,r*.8,-r*.7,r*.3);ctx.lineTo(-r*.83,-r*.65);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-r*.55);ctx.lineTo(0,r*.54);ctx.moveTo(-r*.4,-r*.1);ctx.lineTo(r*.4,-r*.1);ctx.stroke();ctx.restore();return;}
 if(f.kind==='coin'){disk(x,y,r*1.7,'#ffce582b');disk(x,y,r*1.16,'#6f501d');disk(x,y,r*1.05,'#ffdc76');if(icon.complete&&icon.naturalWidth)ctx.drawImage(icon,x-r*.80,y-r*.80,r*1.60,r*1.60);else{ctx.fillStyle='#634718';ctx.font='bold '+r+'px sans-serif';ctx.textAlign='center';ctx.fillText('N',x,y+r*.32)}return}
 const shade=f.kind==='spark'?palette[f.tint]:f.kind==='berry'?['#fb8ac6','#f9be72','#a5e879','#ffa492','#ad9bff','#61d3ff'][f.tint]:f.color;
 disk(x,y,r*1.62,shade+'33');disk(x,y,r*(f.kind==='crystal'?1.11:f.kind==='spark'?1.10:1.13),'#344d70a0');ctx.fillStyle=shade;
 if(f.kind==='crystal'){star(x,y,r*p*.77,r*p*1.16);ctx.fillStyle='#fff6ee';star(x-r*.08,y-r*.29,r*.27,r*.36)}
 else if(f.kind==='berry'){disk(x,y,r,shade);disk(x-r*.23,y-r*.30,r*.30,'#fffaeacc');ctx.strokeStyle='#daffd5';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x,y-r*.79);ctx.lineTo(x+r*.42,y-r*1.21);ctx.stroke()}
 else if(f.kind==='drop'){if(f.magnetTo===0&&!reduced.matches){const h=screenPoint(s.snakes[0]);ctx.save();ctx.strokeStyle='#fff3bba8';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,y);const d=Math.hypot(h.x-x,h.y-y)||1;ctx.lineTo(x+(h.x-x)/d*Math.min(16,d),y+(h.y-y)/d*Math.min(16,d));ctx.stroke();ctx.restore();}star(x,y,r,r);disk(x,y,r*.28,'#fff4cf')}
 else{disk(x,y,r*p,shade);disk(x-r*.23,y-r*.24,r*.32,'#f8fff2af')}
}
function trace(ps){ctx.beginPath();ps.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y))}
function reptile(q,now){
 const r=E.size(q)*D.scale,p=screenPoint(q),ps=[p,...q.tail.map(screenPoint)];if(!ps.some(v=>visible(v.x,v.y,r*2)))return;
 const skin=q.id?skins.get(q.id,q.mass):looks.skin(skins.get(q.id,q.mass),s.t),passing=!q.id&&s.t<s.phaseUntil,burst=q.id?s.t<q.aiDashUntil:s.t<s.dashUntil||passing||!!s.holdBoost;
 if(!q.id&&s.armorRules&&s.t<s.armorUntil){ctx.save();trace(ps);ctx.lineWidth=r*2.65;ctx.strokeStyle=s.t<s.armorFlashUntil?'#f4ffff':'#74dce288';ctx.stroke();ctx.restore();}
 if(burst&&!reduced.matches){ctx.save();trace(ps.slice(0,12));ctx.strokeStyle=q.id?'#ffa45b7a':passing?'#fcdcffc6':'#eaffbead';ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=r*3.4;ctx.stroke();ctx.restore();}
ctx.lineCap=ctx.lineJoin='round';ctx.globalAlpha=passing?.48:q.shield>0?.78:1;
 if(!q.id){trace(ps);ctx.strokeStyle='#e9fff0a0';ctx.lineWidth=r*2.84;ctx.stroke();}
 trace(ps);ctx.strokeStyle='#071726';ctx.lineWidth=r*2.35;ctx.stroke();trace(ps);ctx.strokeStyle=skin.dark;ctx.lineWidth=r*1.99;ctx.stroke();
 trace(ps);ctx.strokeStyle=skin.base;ctx.lineWidth=r*1.58;ctx.stroke();
 if(skin.sheen>.65){ctx.save();ctx.translate(0,-r*.21);trace(ps);ctx.strokeStyle=skin.light+Math.round(skin.sheen*86).toString(16).padStart(2,'0');ctx.lineWidth=r*.49;ctx.stroke();ctx.restore();}
 const stride=skin.pattern==='bands'?4:skin.pattern==='eth-crystal'?4:3;
 for(let i=3;i<ps.length-1;i+=stride){const u=ps[i];if(!visible(u.x,u.y))continue;const v=ps[i-2];ctx.save();ctx.translate(u.x,u.y);ctx.rotate(Math.atan2(v.y-u.y,v.x-u.x));if(!looks.segment(ctx,r,skin,i))skins.segment(ctx,r,skin,i);ctx.restore()}
 if(!q.id&&mode==='play'&&!reduced.matches&&now-evoAt<980){
  const u=(now-evoAt)/980,slot=Math.floor(u*ps.length);
  for(let i=Math.max(0,slot-8);i<Math.min(ps.length,slot+3);i++)if(visible(ps[i].x,ps[i].y))disk(ps[i].x,ps[i].y,r*(.72+u*.25),i%2?'#e8fff18c':'#e4f1ff74');
 }
 if(!q.id){for(const e of bodyFX){const u=(now-e.t)/580;if(u<0||u>=1)continue;ctx.globalAlpha=(1-u)*.86;
 if(e.kind==='crystal'||e.kind==='coin'){const j=Math.max(1,Math.floor(u*ps.length));for(let i=j;i<Math.min(ps.length,j+4);i++)disk(ps[i].x,ps[i].y,r*(.65+(i===j?.18:0)),e.color);}
 else if(e.kind==='berry'||e.kind==='drop'){for(let i=0;i<Math.min(5,ps.length);i++)disk(ps[i].x,ps[i].y,r*.65,e.color)}
 else disk(p.x,p.y,r*(1.02+u*.32),e.color);
 ctx.globalAlpha=passing?.48:q.shield>0?.78:1;
 }}
 if(visible(p.x,p.y)){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(q.angle);skins.face(ctx,r,skin);ctx.restore();if(!q.id)looks.drawHead(ctx,p,r,s.t);
 if(!q.id&&s.armorRules&&s.t<s.armorUntil){ctx.save();ctx.strokeStyle='#b7ffff';ctx.lineWidth=s.t<s.armorFlashUntil?3:1.8;ctx.fillStyle='#214f681f';ctx.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;const x=p.x+Math.cos(a)*r*1.85,y=p.y+Math.sin(a)*r*1.85;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
 if(q.id&&q.windupUntil>s.t){
  const fade=(q.windupUntil-s.t)/E.DASH.aiWindup;ctx.strokeStyle='#ac471f';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,r*(1.37+.35*fade),0,6.2832);ctx.stroke();ctx.strokeStyle='#fff2a1';ctx.lineWidth=1.7;ctx.stroke();ctx.fillStyle='#ffe294';star(p.x,p.y,r*.35,r*.45);
 }
 if(q.id&&q.shield>0){ctx.strokeStyle='#ffffffcf';ctx.lineWidth=1.3;ctx.setLineDash([2,3]);ctx.beginPath();ctx.arc(p.x,p.y,r*1.48,0,6.2832);ctx.stroke();ctx.setLineDash([])}
 if(q.id){ctx.font='700 10px system-ui';ctx.textAlign='center';ctx.lineWidth=2.5;ctx.strokeStyle='#295170';ctx.strokeText(q.name,p.x,p.y-r-7);ctx.fillStyle='#f5ffff';ctx.fillText(q.name,p.x,p.y-r-7)}
 else {ctx.globalAlpha=1;ctx.strokeStyle=passing?'#f7baff':'#edfff6';ctx.lineWidth=passing?2.65:1.55;ctx.beginPath();ctx.arc(p.x,p.y,r*(1.6+(q.shield>0&&!reduced.matches?.16*Math.sin(now*.007):0)),0,6.2832);ctx.stroke();
 if(mode==='play'&&s.t<4.5){const y=p.y-r-15;ctx.textAlign='center';ctx.fillStyle='#0f3e4a';ctx.beginPath();ctx.roundRect(p.x-14,y-11,28,17,8);ctx.fill();ctx.font='800 11px system-ui';ctx.fillStyle='#effff6';ctx.fillText('你',p.x,y+1);}}

 }
 ctx.globalAlpha=1;
}
function draw(now){if(!D.w)return;scenery();looks.drawItems(ctx,screenPoint,D.scale);for(const f of E.allFood(s))food(f,now);for(const q of s.snakes)if(q.id&&q.alive)reptile(q,now);if(s.snakes[0].alive)reptile(s.snakes[0],now);takedown.draw(ctx,now,screenPoint,D.w,D.h,reduced.matches);
 puffs=puffs.filter(p=>now-p.t<450);for(const f of puffs){const u=(now-f.t)/450,p=screenPoint({x:f.x+Math.cos(f.a)*u*f.v,y:f.y+Math.sin(f.a)*u*f.v});ctx.globalAlpha=1-u;disk(p.x,p.y,Math.max(.5,(f.big?3:1.8)*(1-u)),f.color)}ctx.globalAlpha=1;
 if(!reduced.matches&&(s.t<s.dashUntil||s.t<s.phaseUntil||s.holdBoost)&&mode==='play'){const h=s.snakes[0],o=screenPoint(h),nx=Math.cos(h.angle),ny=Math.sin(h.angle);ctx.strokeStyle=s.t<s.phaseUntil?'#f8c9ffcb':'#faffdeb8';ctx.lineWidth=1.4;ctx.beginPath();for(let i=0;i<8;i++){const q=(Math.sin(i*17)*.5+.5)*110+25,sg=(i%2?1:-1)*(16+(i*11)%31),dist=8+((now*.045+i*5)%17),x=o.x-nx*q-ny*sg,y=o.y-ny*q+nx*sg;ctx.moveTo(x,y);ctx.lineTo(x-nx*dist,y-ny*dist)}ctx.stroke()}
}
authority?.bind({canApplyPaid:()=>accountRun&&mode==='play'&&!s.ended&&s.snakes[0].alive,snapshotText:()=>JSON.stringify(E.snapshot(s)),snapshot(snapshot,meta){if(meta.receipt?.debit>0)message('突围已确认 · −'+meta.receipt.debit+' NewCoin',1800);if(meta.preservePrediction){if(snapshot){const expected=E.restore(snapshot);for(const input of meta.replay||[]){if(expected.ended)break;if(input.paid)E.dash(expected,true,2);if(input.free)E.dash(expected,false);E.step(expected,1/60,{target:input.target,boost:input.boost===true});}if(JSON.stringify(E.snapshot(expected))!==JSON.stringify(E.snapshot(s)))return false;}if(meta.settlement)window.SnakeRank?.finishAuthority(meta.settlement);hud();return true;}if(meta.settlement)window.SnakeRank?.finishAuthority(meta.settlement);if(!snapshot){hud();return;}s=E.restore(snapshot);for(const input of meta.replay||[]){if(s.ended)break;if(input.paid)E.dash(s,true,2);if(input.free)E.dash(s,false);E.step(s,1/60,{target:input.target,boost:input.boost===true});}if(meta.runId!==visualRunId){visualRunId=meta.runId;c={x:s.snakes[0].x,y:s.snakes[0].y};puffs=[];bodyFX=[];takedown.clear();looks.reset();}if(meta.phase){sound('phase');message(meta.kind==='recover'?'恢复此前已确认的突围':'突围 · −2',900);}if(s.ended&&accountRun){controlsOff();screen('over');}hud();draw(performance.now());},change(view){hud();updateDash();renderOutcome();extra.setAttribute('aria-busy',String(view.paidPending));extra.classList.toggle('requesting',view.paidPending);if(view.paidPending&&!paidPendingBefore)message('正在确认突围…',1400);paidPendingBefore=view.paidPending;if(view.notice==='confirmed_prefix_expired')message('此前突围已确认 −'+(view.receipt?.debit||0)+' NewCoin；本局后续不计榜或积分',2500);if(view.notice==='confirmation_unknown')message('积分待确认，重连后自动核对',1500,'recovery');if(view.notice==='pending_escape_limit')message('前两次突围待确认，请稍后再试',1500);if(['spend_rejected','round_not_eligible','offline_round_unranked'].includes(view.notice))message(view.notice==='spend_rejected'?'积分不足，本局后续不计榜或积分':'本局后续不计榜或积分，可继续游戏',2200);if(view.notice==='connection_retry')message(starting&&mode==='over'?'下一局连接重试中…':'连接重试中…',1400,starting&&mode==='over'?'next':'recovery');if(view.notice==='escape_unconfirmed')message('突围尚未确认，本次未扣币');if(view.notice==='insufficient_balance')message('NewCoin 不足，本次未扣币');if(view.notice==='spending_paused')message('账户突围暂不可用，本次未扣币');if(view.notice==='spend_time_limit')message('本局临近时限，本次未扣币');if(accountRun&&view.limitReached){controlsOff();screen('over');$('snake-result-board').hidden=false;}if(accountRun&&(view.error||(!view.active&&view.ready))){controlsOff();if(mode!=='over')screen('paused');message(mode==='over'?'下一局连接未完成，请点再玩一局重试':'网络确认未完成，点继续恢复本局',2000,mode==='over'?'next':'recovery');}}});
new ResizeObserver(resize).observe(canvas);badge();musicBadge();screen('idle');resize();
})();
