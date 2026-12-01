/* Pure cosmetic layer; never writes engine, scores, currency or identity. */
(function(root){'use strict';
const colors=['#ff8c64','#68ba87','#71c7ed','#bccfe6','#f2c25b','#9fc0ac','#e6aac8','#a67ad4','#e99362','#89a4b8','#57c6d5','#b998df'];
const zodiac=['白羊','金牛','双子','巨蟹','狮子','处女','天秤','天蝎','射手','摩羯','水瓶','双鱼'].map((n,i)=>({id:'zodiac-'+i,group:'zodiac',name:n+'座普莱',label:['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'][i],color:colors[i],asset:'/play/assets/fortune-v32/zodiac-'+i+'.jpg'}));
const flags=[['BN','文莱','🇧🇳','#f4ce51'],['KH','柬埔寨','🇰🇭','#bd4e6d'],['ID','印度尼西亚','🇮🇩','#e86067'],['MY','马来西亚','🇲🇾','#789edc'],['MM','缅甸','🇲🇲','#65b784'],['PH','菲律宾','🇵🇭','#6c8fd0'],['SG','新加坡','🇸🇬','#e87983'],['TH','泰国','🇹🇭','#8b83b6'],['TL','东帝汶','🇹🇱','#df9261'],['VN','越南','🇻🇳','#db645c']].map(([id,name,label,color])=>({id:'flag-'+id,group:'flag',name,label,color}));
const tokens=[['BTC','₿','#edab58'],['ETH','Ξ','#a1a9e9'],['BNB','BNB','#e1bc51']].map(([id,label,color])=>({id:'token-'+id,group:'token',name:id,label,color}));
const catalogue=Object.freeze([...tokens,...flags,...zodiac].map(Object.freeze));
function create({onPickup=()=>{},ImageClass=root.Image}={}){
 let active=null,items=[],nextAt=1,serial=Math.floor(Math.random()*catalogue.length);const images=new Map();
 function image(theme){if(!theme.asset||!ImageClass)return null;if(!images.has(theme.asset)){const im=new ImageClass();im.src=theme.asset;images.set(theme.asset,im);}return images.get(theme.asset);}
 function place(theme,s){const h=s.snakes[0],d=62;items=[{theme,x:h.x+Math.cos(h.angle)*d,y:h.y+Math.sin(h.angle)*d,expires:s.t+18}];image(theme);}
 function offer(id,s){const theme=catalogue.find(t=>t.id===id);if(!theme)return false;place(theme,s);return true;}
 function tick(s){
  if(active&&s.t>=active.until)active=null;
  items=items.filter(i=>i.expires>s.t);
  if(!items.length&&s.t>=nextAt){place(catalogue[serial++%catalogue.length],s);nextAt=s.t+8;}
  const h=s.snakes[0];if(!h.alive||s.ended)return;
  for(const item of items)if(Math.hypot(h.x-item.x,h.y-item.y)<17){active={theme:item.theme,until:s.t+10};items=[];nextAt=s.t+14;onPickup(item.theme);break;}
 }
 function current(t){return active&&t<active.until?active.theme:null;}
 function skin(base,t){const theme=current(t);if(!theme)return base;if(theme.id==='token-BTC')return{...base,base:'#c98744',dark:'#603b25',light:'#ffe4a5',head:'round',pattern:'btc-round',sheen:.85};if(theme.id==='token-ETH')return{...base,base:'#81c5ea',dark:'#244e83',light:'#efffff',head:'ice',pattern:'eth-crystal',sheen:.95};if(theme.id==='token-BNB')return{...base,base:'#252b31',dark:'#121d29',light:'#ffd75e',head:'mask',pattern:'bnb-block',sheen:.5};return{...base,base:theme.color,dark:'#183d56',light:'#ffffff',pattern:'bands',sheen:.8};}
 function badge(ctx,t,x,y,r){ctx.save();ctx.translate(x,y);ctx.fillStyle=t.color;ctx.strokeStyle='#ffffff';ctx.lineWidth=1.5;ctx.beginPath();if(t.group==='flag')ctx.roundRect(-r*1.2,-r*.8,r*2.4,r*1.6,3);else if(t.group==='token'){ctx.moveTo(0,-r*1.2);ctx.lineTo(r*1.1,0);ctx.lineTo(0,r*1.2);ctx.lineTo(-r*1.1,0);ctx.closePath();}else ctx.arc(0,0,r*1.12,0,Math.PI*2);ctx.fill();ctx.stroke();
 const im=image(t);if(im?.complete&&im.naturalWidth){ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.clip();ctx.drawImage(im,0,100,450,450,-r,-r,r*2,r*2);ctx.restore();}else{ctx.fillStyle='#102e45';ctx.font=`800 ${t.group==='flag'?r*1.8:t.label==='BNB'?r*.7:r*1.4}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t.label,0,.5);}ctx.restore();}
 function drawItems(ctx,point,scale){for(const i of items){const p=point(i);badge(ctx,i.theme,p.x,p.y,11*scale);}}
 function drawHead(ctx,p,r,t){const theme=current(t);if(!theme)return;if(theme.group==='token'){ctx.save();ctx.fillStyle=theme.id==='token-BNB'?'#ffe390':'#fff8de';ctx.strokeStyle=theme.id==='token-ETH'?'#315582':'#62451f';ctx.lineWidth=1.2;ctx.font=`900 ${r*(theme.id==='token-BNB'?.55:.9)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText(theme.label,p.x-r*.25,p.y);ctx.fillText(theme.label,p.x-r*.25,p.y);ctx.restore();}else badge(ctx,theme,p.x,p.y,r*.92);}
 function segment(ctx,r,skin,i){if(!['btc-round','eth-crystal','bnb-block'].includes(skin.pattern))return false;ctx.save();ctx.lineWidth=Math.max(.7,r*.09);ctx.strokeStyle=skin.dark;
 if(skin.pattern==='btc-round'){ctx.fillStyle=i%2?'#d99b53':'#b77438';ctx.beginPath();ctx.ellipse(0,0,r*.65,r*.93,0,0,6.2832);ctx.fill();ctx.stroke();ctx.strokeStyle='#ffe5a3';ctx.lineWidth=r*.12;ctx.beginPath();ctx.ellipse(-r*.05,0,r*.42,r*.67,0,-1.6,1.6);ctx.stroke();}
 else if(skin.pattern==='eth-crystal'){ctx.beginPath();ctx.moveTo(r*.8,0);ctx.lineTo(-r*.12,-r*1.06);ctx.lineTo(-r*.7,0);ctx.lineTo(-r*.12,r*1.06);ctx.closePath();ctx.fillStyle=i%2?'#91d6ef':'#5c99d3';ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(r*.8,0);ctx.lineTo(-r*.12,-r*1.06);ctx.lineTo(-r*.12,r*.25);ctx.closePath();ctx.fillStyle='#e8ffffbd';ctx.fill();}
 else{ctx.fillStyle='#d7ab39';ctx.beginPath();ctx.moveTo(-r*.65,-r*.67);ctx.lineTo(r*.38,-r*.88);ctx.lineTo(r*.73,-r*.31);ctx.lineTo(r*.73,r*.31);ctx.lineTo(r*.38,r*.88);ctx.lineTo(-r*.65,r*.67);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#252b31';ctx.fillRect(-r*.30,-r*.26,r*.52,r*.52);ctx.fillStyle='#ffe295';ctx.fillRect(-r*.09,-r*.09,r*.18,r*.18);}
 ctx.restore();return true;}

 return{offer,tick,current,skin,segment,drawItems,drawHead,reset(){active=null;items=[];nextAt=1;serial=Math.floor(Math.random()*catalogue.length);},snapshot(){return{active:active?{id:active.theme.id,until:active.until}:null,items:items.map(i=>({id:i.theme.id,x:i.x,y:i.y}))};}};
}
const api={catalogue,create};if(typeof module==='object'&&module.exports)module.exports=api;else root.SnakeLooks=api;
})(typeof window!=='undefined'?window:globalThis);
