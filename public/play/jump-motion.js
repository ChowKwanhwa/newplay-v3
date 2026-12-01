/* Isolated motion trial. Pure presentation; never writes a Game object. */
(function(root){'use strict';
const anchors=[{"cx": 0.5511049723756906, "cy": 0.5193370165745856, "bottom": 0.9392265193370166, "height": 0.8397790055248618}, {"cx": 0.505524861878453, "cy": 0.5593922651933702, "bottom": 0.93646408839779, "height": 0.7541436464088398}, {"cx": 0.5165745856353591, "cy": 0.511049723756906, "bottom": 0.9281767955801105, "height": 0.8342541436464088}, {"cx": 0.4930939226519337, "cy": 0.5414364640883977, "bottom": 0.8950276243093923, "height": 0.7071823204419889}, {"cx": 0.569060773480663, "cy": 0.468232044198895, "bottom": 0.787292817679558, "height": 0.638121546961326}, {"cx": 0.47651933701657456, "cy": 0.5220994475138122, "bottom": 0.8729281767955801, "height": 0.7016574585635359}, {"cx": 0.48756906077348067, "cy": 0.4889502762430939, "bottom": 0.7900552486187845, "height": 0.6022099447513812}, {"cx": 0.5151933701657458, "cy": 0.47651933701657456, "bottom": 0.8011049723756906, "height": 0.649171270718232}, {"cx": 0.5524861878453039, "cy": 0.48066298342541436, "bottom": 0.8674033149171271, "height": 0.7734806629834254}, {"cx": 0.5096685082872928, "cy": 0.47513812154696133, "bottom": 0.9060773480662984, "height": 0.861878453038674}, {"cx": 0.47790055248618785, "cy": 0.5276243093922652, "bottom": 0.919889502762431, "height": 0.7845303867403315}, {"cx": 0.46685082872928174, "cy": 0.49171270718232046, "bottom": 0.919889502762431, "height": 0.856353591160221}];
function select(flight, options={}) {
 if(!flight||options.disabled||options.reduced||options.ready===false)return null;
 const p=Math.max(0,Math.min(1,flight.elapsed/flight.duration));
 if(!Number.isFinite(p))return null;
 const full=flight.automatic===true&&flight.energyFinal===true;
 const frames=full?[2,3,4,5,6,7,8,9]:[2,3,3,9];
 return {frame:frames[Math.min(frames.length-1,Math.floor(p*frames.length))],progress:p,kind:full?'somersault':'light'};
}
let atlas=null,cell=256,pending=null,failed=false;
function load(high=false){if(pending)return pending;if(typeof Image==='undefined')return Promise.resolve(false);
 cell=high?384:256; pending=new Promise(resolve=>{const im=new Image();im.onload=async()=>{try{if(im.decode)await im.decode();if(im.naturalWidth!==cell*4||im.naturalHeight!==cell*3)throw Error('atlas size');atlas=im;resolve(true);}catch(_){failed=true;resolve(false);}};im.onerror=()=>{failed=true;resolve(false);};im.src='assets/plai-motion/poses-'+cell+'.webp';});return pending;}
function draw(ctx,flight,pos,scale,right,options={}){const state=select(flight,{...options,ready:!!atlas});if(!state)return false;
 const a=anchors[state.frame],size=106/.84*scale;
 // Constant body scale; normalized centre retains tuck size rather than stretching it.
 // At launch/landing blend centre toward foot anchor, eliminating a floating foot pop.
 const edge=Math.max(0,1-Math.min(state.progress,1-state.progress)/.18);
 const cy=a.cy*(1-edge)+(a.bottom-53/ (106/.84))*edge;
 ctx.save();ctx.translate(pos.x,pos.y-53*scale);if(!right)ctx.scale(-1,1);
 ctx.drawImage(atlas,(state.frame%4)*cell,Math.floor(state.frame/4)*cell,cell,cell,-a.cx*size,-cy*size,size,size);ctx.restore();return true;}
const api={select,load,draw,status:()=>({ready:!!atlas,failed,cell,decodedBytes:atlas?cell*cell*12*4:0})};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PlaiJumpMotion=api;
})(typeof window!=='undefined'?window:globalThis);
