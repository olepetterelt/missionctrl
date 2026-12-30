// Fraction of a unit-radius stellar disk covered by a planet of radius r.
// d is the projected separation of centers in stellar radii.
export function occultation(d,r) {
  d=Math.abs(d);
  if(d>=1+r) return 0;
  if(d<=Math.abs(1-r)) return Math.min(1,r*r);
  const a=(d*d+1-r*r)/(2*d), b=(d-a)/r;
  const acos=v=>Math.acos(Math.max(-1,Math.min(1,v)));
  return (acos(a)+r*r*acos(b)-d*Math.sqrt(Math.max(0,1-a*a)))/Math.PI;
}
export function canvasContext(canvas) {
  const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(devicePixelRatio,2);
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)) {
    canvas.width=Math.round(w*scale);
    canvas.height=Math.round(h*scale);
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,w,h);
  return {ctx,w,h};
}
export function disk(ctx,x,y,r,color) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fillStyle=color;
  ctx.fill();
}
