import {axes,position,readings,sample} from './track.js';
import {texture,globe} from '../orbit-lab/drawing.js?v=moons1';

const sprites=new Map();
function surface(name,ready){
  const image=texture(name);
  if(!image.complete){image.onload=ready;return;}
  if(!image.naturalWidth)return;
  if(!sprites.has(name))sprites.set(name,globe(image,180));
  return sprites.get(name);
}
function prepare(canvas){
  const ratio=Math.min(2,devicePixelRatio||1);
  canvas.width=canvas.clientWidth*ratio;
  canvas.height=canvas.clientHeight*ratio;
  const ctx=canvas.getContext('2d');
  ctx.scale(ratio,ratio);
  return ctx;
}
function dot(ctx,x,y,r,c){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=c;ctx.fill();
}
function trace(ctx,points,color,width,dash=[]){
  ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.setLineDash(dash);
  for(const [x,y] of points)ctx.lineTo(x,y);
  ctx.stroke();ctx.setLineDash([]);
}
export function plot(canvas,chart,rows,view,repaint){
  const {start,end,fly}=view;
  const ctx=prepare(canvas),g=prepare(chart);
  const w=canvas.clientWidth,h=canvas.clientHeight,cw=chart.clientWidth,ch=chart.clientHeight;
  const plane=fly&&axes(rows,fly[1]);
  const visible=[sample(rows,start),...rows.filter(r=>r[0]>start&&r[0]<end),sample(rows,end)];
  const path=visible.map(r=>position(r,plane));
  const range=r=>fly?readings(r).altitude:readings(r).earth;
  const values=visible.map(range);
  const max=Math.max(...values);
  const gx=t=>cw*(t-start)/(end-start),gy=v=>ch-3-(ch-9)*v/max;
  const graph=visible.map((r,i)=>[gx(r[0]),gy(values[i])]);
  // Fit the whole trajectory once. Keep a fixed scale while stepping through the archive.
  const xs=path.map(p=>p[0]),ys=path.map(p=>p[1]);
  const right=fly?1738:Math.max(...visible.map(r=>Math.hypot(...r.slice(4))));
  const x0=Math.min(...xs,fly?-1738:0),x1=Math.max(...xs,right);
  const y0=Math.min(...ys,-1738),y1=Math.max(...ys,1738);
  const scale=Math.min((w-78)/(x1-x0),(h-146)/(y1-y0));
  const xy=([x,y])=>[w/2+(x-(x0+x1)/2)*scale,h/2+6-(y-(y0+y1)/2)*scale];
  const points=path.map(xy);
  const backdrop=document.createElement('canvas');
  backdrop.width=canvas.width;backdrop.height=canvas.height;
  const base=backdrop.getContext('2d');
  base.scale(canvas.width/w,canvas.height/h);
  for(let i=1;i<240;i++)dot(base,(i*.618%1)*w,((i*i*.4581)%1)*h,i%6?.45:.9,'#bbd9ff70');
  const pitch=scale*(fly?5000:50000),[cx,cy]=xy([0,0]);
  for(let x=cx%pitch;x<w;x+=pitch)trace(base,[[x,0],[x,h]],'#88b4e01c',1);
  for(let y=cy%pitch;y<h;y+=pitch)trace(base,[[0,y],[w,y]],'#88b4e01c',1);
  const earth=fly?null:surface('Earth',repaint),moon=surface('Moon',repaint);
  const label=(name,x,y,color)=>{
    ctx.strokeStyle='#06101d';ctx.lineWidth=4;ctx.lineJoin='round';
    ctx.strokeText(name,x,y);ctx.fillStyle=color;ctx.fillText(name,x,y);
  };
  function body(name,image,[x,y],radius,color){
    ctx.save();ctx.shadowBlur=14;ctx.shadowColor=color;
    if(image)ctx.drawImage(image,x-radius,y-radius,radius*2,radius*2);
    else dot(ctx,x,y,radius,color);
    ctx.restore();
    label(name,x,y+radius+16,'#bcd5ee');
  }
  return row=>{
    const [x,y]=xy(position(row,plane));
    const tick=row[0];
    ctx.clearRect(0,0,w,h);ctx.drawImage(backdrop,0,0,w,h);
    ctx.textAlign='center';ctx.font='12px ui-monospace, monospace';
    if(!fly)body('Earth',earth,[cx,cy],w<420?14:20,'#409cfb');
    body('Moon',moon,fly?[cx,cy]:xy([Math.hypot(...row.slice(4)),0]),fly?1737.4*scale:10,'#a2b5d3');
    let split=0;
    while(split<visible.length&&visible[split][0]<=tick)split++;
    trace(ctx,[[x,y],...points.slice(split)],'#8ba8c8',1.5,[5,4]);
    ctx.shadowBlur=6;ctx.shadowColor='#378de0';
    trace(ctx,[...points.slice(0,split),[x,y]],'#68c1ff',2);
    ctx.shadowBlur=0;
    dot(ctx,x,y,8,'#f4bf5633');dot(ctx,x,y,5,'#071a29');dot(ctx,x,y,3.6,'#ffd083');
    label('Orion',x,y-15,'#ffdb98');
    g.clearRect(0,0,cw,ch);
    trace(g,graph,'#6fbefe',1.5);
    g.lineTo(cw,ch);g.lineTo(0,ch);g.fillStyle='#356b9e42';g.fill();
    trace(g,[[gx(tick),0],[gx(tick),ch]],'#ffd583',1.5);
    dot(g,gx(tick),gy(range(row)),3.5,'#ffd583');
  };
}
