/* Standalone optional Canvas 2D helper; no gameplay or scheduling logic.
 * Load layers/engraving-uv.png before calling. Draw once ONLY on layer zero.
 * quad order = back, right, front, left. Points must be screen coordinates
 * expressed in the same coordinate system as ctx (CSS units OR backing pixels).
 */
(function(scope){
 function matrix(quad,w=1024,h=1024){
  if(!Array.isArray(quad)||quad.length!==4||quad.some(p=>p.length!==2||p.some(v=>!Number.isFinite(v))))throw new Error('Four finite [x,y] corners required: back,right,front,left');
  const [p0,p1,p2,p3]=quad;
  const err=Math.hypot(p1[0]+p3[0]-p0[0]-p2[0],p1[1]+p3[1]-p0[1]-p2[1]);
  if(err>1)throw new Error('Not a parallelogram: use a true projective texture or existing 3D plane, not this affine helper');
  if(w<=0||h<=0)throw new Error('Invalid texture size');
  return [(p1[0]-p0[0])/w,(p1[1]-p0[1])/w,(p3[0]-p0[0])/h,(p3[1]-p0[1])/h,p0[0],p0[1]];
 }
 function draw(ctx,image,quad){
  const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  if(!w||!h)throw new Error('Engraving image must finish loading first');
  const m=matrix(quad,w,h);ctx.save();
  try{ctx.beginPath();ctx.moveTo(...quad[0]);for(let i=1;i<4;i++)ctx.lineTo(...quad[i]);ctx.closePath();ctx.clip();ctx.transform(...m);ctx.drawImage(image,0,0,w,h);}finally{ctx.restore();}
 }
 scope.PlaiEngraving={matrix,draw};
 if(typeof module!=='undefined')module.exports={matrix,draw};
})(typeof window!=='undefined'?window:globalThis);
