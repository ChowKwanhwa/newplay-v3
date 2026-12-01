(function(g){
'use strict';
const bpm=112, interval=60/bpm/4, bass=[41,44,46,39], melody=[[72,75,77,79],[75,79,82,79],[77,80,84,84],[74,79,82,79]];
const hz=n=>440*2**((n-69)/12);
function make(ac,master,{later=setInterval,cancel=clearInterval}={}){
 let session=null;
 function start(){
  if(session||ac.state!=='running')return;
  const bus=ac.createGain();bus.connect(master);bus.gain.value=.0001;bus.gain.setTargetAtTime(.46,ac.currentTime,.10);
  const state=session={bus,when:ac.currentTime+.025,beat:0,timer:null}; 
  function note(at,f,to,d,vol,type='sine'){
   const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(to,at+d*.79);a.gain.setValueAtTime(.0001,at);a.gain.exponentialRampToValueAtTime(vol,at+.008);a.gain.exponentialRampToValueAtTime(.0001,at+d);o.connect(a);a.connect(bus);o.start(at);o.stop(at+d+.012);
  }
  function schedule(){
   if(session!==state||ac.state!=='running')return;
   const now=ac.currentTime;if(state.when<now-.03)state.when=now+.015;
   while(state.when<now+.16){
    const n=state.beat%16,bar=Math.floor(state.beat/16)%4,a=state.when;
    if([0,7,8,14].includes(n))note(a,102,38,.16,n===0?.075:.052);
    if(n===4||n===12){note(a,192,115,.10,.034,'triangle');note(a,1070,740,.068,.019,'square')}
    if(n%2===0){note(a,1900+(n%4)*190,1300,.041,n%4?.012:.008,'square')}
    if([0,3,6,8,11,14].includes(n)){
     const b=hz(bass[bar]+([6,14].includes(n)?12:[3,11].includes(n)?7:0));note(a,b,b*.993,.21,.066,'triangle');
    }
    if([2,5,9,13].includes(n)){const f=hz(melody[bar][[2,5,9,13].indexOf(n)]);note(a,f,f*.996,.25,.028);note(a+.016,f*2,f*1.985,.18,.010,'triangle')}
    state.when+=interval;state.beat++;
   }
  }
  schedule();state.timer=later(schedule,30);
 }
 function stop(){
  if(!session)return;const old=session;session=null;cancel(old.timer);
  const t=ac.currentTime;old.bus.gain.cancelScheduledValues(t);old.bus.gain.setTargetAtTime(.0001,t,.028);
  setTimeout(()=>old.bus.disconnect(),460);
 }
 function duck(){
  if(!session)return;const p=session.bus.gain,t=ac.currentTime;p.cancelScheduledValues(t);p.setTargetAtTime(.135,t,.023);p.setTargetAtTime(.46,t+.44,.14);
 }
 return {start,stop,duck,active:()=>!!session};
}
g.SnakeMusic={make};
})(globalThis);
