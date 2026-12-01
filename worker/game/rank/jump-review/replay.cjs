'use strict';
const {Game,MAX_HOLD}=require('./v46-engine.cjs');
const VERSION='jump-v46-trace-1';
const LIMITS=Object.freeze({actions:100000,ticks:100000,seconds:3600});
function replayJump(seed,actions,flags={}) {
 const fail=m=>{throw new Error('Jump trace: '+m);};
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)fail('server seed must be uint32');
 if(!Array.isArray(actions)||actions.length>LIMITS.actions)fail('action limit');
 if(!flags||typeof flags!=='object'||Array.isArray(flags)||Object.keys(flags).some(k=>!['reduced','readableFinal'].includes(k)))fail('flags');
 for(const v of Object.values(flags))if(typeof v!=='boolean')fail('flag type');
 if(flags.reduced&&flags.readableFinal)fail('reduced motion cannot enable final animation');
 const g=new Game(seed);g.readableFinal=!!flags.readableFinal;
 let duration=0,perfect=0,automatic=0,rareSequences=0;const pickups=new Map();
 function* expand(){let ticks=0;for(const a of actions){if(a?.type==='ticks'){if(Object.keys(a).length!==2||!Array.isArray(a.runs)||a.runs.length>100000)fail('tick runs');for(const pair of a.runs){if(!Array.isArray(pair)||pair.length!==2||!Number.isInteger(pair[1])||pair[1]<1||pair[1]>100000)fail('tick count');ticks+=pair[1];if(ticks>LIMITS.ticks)fail('tick limit');for(let n=0;n<pair[1];n++)yield {type:'tick',dt:pair[0]};}}else{if(a?.type==='tick'&&++ticks>LIMITS.ticks)fail('tick limit');yield a;}}}
 let i=-1;for(const a of expand()){i++;
  if(!a||typeof a!=='object'||Array.isArray(a))fail('action '+i);
  const keys={begin:['type'],launch:['type','hold'],tick:['type','dt'],pause:['type'],resume:['type'],revive:['type'],motionReady:['type']}[a.type];
  if(!keys||Object.keys(a).length!==keys.length||!keys.every(k=>Object.hasOwn(a,k)))fail('schema '+i);
  let ok=true,event=null;
  switch(a.type){
   case 'begin':ok=g.begin();break;
   case 'launch':if(!Number.isFinite(a.hold)||a.hold<0||a.hold>MAX_HOLD)fail('hold '+i);ok=g.launch(a.hold);break;
   case 'tick':if(!Number.isFinite(a.dt)||a.dt<0||a.dt>.05)fail('dt '+i);duration+=a.dt;if(duration>LIMITS.seconds)fail('duration limit');event=g.step(a.dt);break;
   case 'pause':ok=g.pause();break;
   case 'resume':ok=g.resume();break;
   case 'revive':ok=g.revive();break;
   case 'motionReady':if(flags.reduced||g.readableFinal)ok=false;else g.readableFinal=true;break;
  }
  if(!ok)fail('illegal transition '+i);
  if(event?.type==='land'){if(event.coinReward&&!pickups.has(event.platformId))pickups.set(event.platformId,Object.freeze({platformId:event.platformId,amount:event.coinReward,surprise:event.surprise===true,style:event.surpriseStyle||null}));if(event.centered)perfect++;if(event.automatic)automatic++;}
  if(event?.spring&&event.energyTotal===5)rareSequences++;
 }
 return Object.freeze({pickups:Object.freeze([...pickups.values()]),version:VERSION,seed,score:g.score,jumps:g.jumps,bestCombo:g.bestCombo,perfect,automatic,rareSequences,revived:g.revived,state:g.state,complete:g.state==='over',duration,readableFinal:g.readableFinal});
}
module.exports={replayJump,VERSION,LIMITS};
