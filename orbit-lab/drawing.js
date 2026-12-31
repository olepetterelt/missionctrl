// Orthographic projection of a local equirectangular map with fixed sunlight.
// Rebuild only when the central body or viewport changes.
const tau=Math.PI*2;
function surface(width,height){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas;
}
const textures=new Map();
export function texture(name){
  if(!textures.has(name)){
    const source=new Image();
    const file=name==='Venus'?'venus_atmosphere':name.toLowerCase();
    source.src=name==='Earth'?'/assets/earth-day.jpg':'/assets/textures/'+file+'.jpg';
    textures.set(name,source);
  }
  return textures.get(name);
}

export function globe(source,size,elevation=0){
  const sample=surface(1024,512).getContext('2d');
  sample.drawImage(source,0,0,1024,512);
  const pixels=sample.getImageData(0,0,1024,512).data;
  const out=surface(size,size),ctx=out.getContext('2d');
  const img=ctx.createImageData(size,size);
  for(let j=0;j<size;j++){
    const y=1-2*(j+.5)/size;

    for(let i=0;i<size;i++){
      const x=2*(i+.5)/size-1;
      if(x*x+y*y>1)continue;
      const z=Math.sqrt(1-x*x-y*y);
      const up=Math.max(-1,Math.min(1,y*Math.cos(elevation)+z*Math.sin(elevation)));
      const row=Math.min(511,Math.floor(512*(.5-Math.asin(up)/Math.PI)));
      const column=Math.floor(1024*(.55+Math.atan2(x,z*Math.cos(elevation)-y*Math.sin(elevation))/tau))%1024;
      const from=4*(row*1024+column),to=4*(j*size+i);
      const light=.12+1.09*Math.sqrt(Math.max(0,-.66*x+.44*y+.61*z));
      const rim=(1-z)**3;
      for(let k=0;k<3;k++)img.data[to+k]=pixels[from+k]*light+rim*(50+40*k);
      img.data[to+3]=255;
    }
  }
  ctx.putImageData(img,0,0);
  return out;
}

function dot(ctx,x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=color;ctx.fill();
}
function layer(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const ratio=Math.min(2,devicePixelRatio||1);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const background=surface(canvas.width,canvas.height);
  const ctx=background.getContext('2d');
  ctx.scale(ratio,ratio);
  const front=canvas.getContext('2d');
  return {ctx,w,h,ratio,paint(){
    front.resetTransform();
    front.drawImage(background,0,0);
    front.scale(ratio,ratio);
    return front;
  }};
}

export function diagram(scene,curve,o,repaint){
  const {ctx,w,h,ratio,paint}=layer(scene);
  const a=Math.min(w*.43,(h-68)/2*o.a/o.b);
  const scale=a/o.a,b=o.b*scale,radius=o.radius*scale;
  const cx=w/2+a*o.e,cy=h/2;
  ctx.fillStyle='#070f19';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#172435';ctx.lineWidth=.7;
  ctx.beginPath();
  for(let x=w/2%40;x<w;x+=40){ctx.moveTo(x,0);ctx.lineTo(x,h);}
  for(let y=cy%40;y<h;y+=40){ctx.moveTo(0,y);ctx.lineTo(w,y);}
  ctx.stroke();
  for(let i=1;i<110;i++)dot(ctx,w*(i*.73519%1),h*(i*i*.3491%1),i%4?.55:.9,'#bddeff65');
  const img=texture(o.name);
  const size=Math.ceil(radius*2*ratio);
  const drawBody=()=>{
    dot(ctx,cx,cy,radius,o.color);
    if(img.complete&&img.naturalWidth){
      ctx.drawImage(globe(img,size),cx-radius,cy-radius,2*radius,2*radius);
    }
  };
  drawBody();
  if(!img.complete)img.onload=()=>{drawBody();track();repaint();};
  function track(){
    ctx.beginPath();ctx.ellipse(w/2,cy,a,b,0,0,tau);
    ctx.lineWidth=1.6;ctx.strokeStyle='#61b8ff';ctx.stroke();
    for(let i=0;i<24;i++){
      const {x,y}=o.state(i/24);
      dot(ctx,cx+x*scale,cy-y*scale,1.7,'#d7edff');
    }
    ctx.fillStyle='#b6cbe1';ctx.font='11px monospace';
    ctx.textAlign='left';ctx.fillText('HIGH · '+o.high.toLocaleString('en-US')+' km',12,20);
    ctx.textAlign='right';ctx.fillText('LOW · '+o.low.toLocaleString('en-US')+' km',w-12,h-12);
  }
  track();
  const graph=layer(curve),g=graph.ctx;
  const slow=o.state(.5).speed,fast=o.state(0).speed;
  const gx=t=>8+t*(graph.w-16);
  const gy=v=>o.low===o.high?50:18+64*(fast-v)/(fast-slow);
  g.fillStyle='#12161d';g.fillRect(0,0,graph.w,graph.h);
  g.strokeStyle='#354457';g.beginPath();
  for(const i of [18,50,82]){g.moveTo(0,i);g.lineTo(graph.w,i);}
  g.stroke();
  g.strokeStyle='#74cfb4';g.lineWidth=2;g.beginPath();
  for(let i=0;i<=300;i++)g.lineTo(gx(i/300),gy(o.state(i/300).speed));
  g.stroke();g.fillStyle='#acbdd2';g.font='11px monospace';
  g.fillText(fast.toFixed(2),8,11);
  if(o.low!==o.high)g.fillText(slow.toFixed(2),graph.w/2-12,97);
  return (t,p)=>{
    const f=paint();
    const x=cx+scale*p.x,y=cy-scale*p.y;
    f.save();f.translate(x,y);f.rotate(Math.atan2(-p.vy,p.vx));
    const length=Math.min(35,h*.07+3);
    f.strokeStyle='#ffc77c';f.lineWidth=2;f.lineJoin='round';
    f.beginPath();f.moveTo(0,0);f.lineTo(length,0);f.lineTo(length-6,-4);f.moveTo(length,0);f.lineTo(length-6,4);f.stroke();
    dot(f,0,0,7,'#07111e');dot(f,0,0,4.5,'#ffc77c');f.restore();
    const chart=graph.paint();
    chart.fillStyle='#fed59c99';chart.fillRect(gx(t),12,1,76);
    dot(chart,gx(t),gy(p.speed),4,'#ffd18b');
  };
}
