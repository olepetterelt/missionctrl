import {au,distance} from './math.js';

const stars=Array.from({length:530},()=>[Math.random(),Math.random(),Math.random()]);
const circle=2*Math.PI;
export function render(canvas,view,home,rows,id,pulse){
  const ctx=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return [];
  const scale=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  }
  ctx.setTransform(scale,0,0,scale,0,0);
  const center=view.origin==='Earth'?home:[0,0,0];
  const craft=rows.find(r=>r.id===id);
  const objects=[{name:'Sun',ship:[0,0,0],color:'#ffc664'},{name:'Earth',ship:home,color:'#75baff'},...rows];
  const extent=view.scale==='focus'?Math.max(distance(craft.ship,center),distance(home,center))*1.12:
    Math.max(...objects.map(r=>distance(r.ship,center)))*1.08;
  const r=Math.min(w*.455,h*.39);
  const radius=d=>r*(view.scale==='log'?Math.log1p(d/(au*.002))/Math.log1p(extent/(au*.002)):d/extent);
  const c=Math.cos(view.yaw),s=Math.sin(view.yaw),a=Math.cos(view.pitch),b=Math.sin(view.pitch);
  function project(p){
    const [x,y,z]=p.map((v,i)=>v-center[i]),d=Math.hypot(x,y,z),k=radius(d)/(d||1);
    return [w/2+k*(c*x-s*y),h/2-k*(a*(s*x+c*y)+b*z)];
  }
  const bg=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.7);
  bg.addColorStop(0,'#0a2440');bg.addColorStop(1,'#030711');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  for(const [x,y,size] of stars){
    ctx.fillStyle='rgba(193,222,255,'+(.17+size*.55)+')';
    ctx.fillRect(x*w,y*h,.4+size,.4+size);
  }
  ctx.lineWidth=1;
  ctx.strokeStyle='#719ad12b';
  for(let i=0;i<12;i++){
    const angle=i*circle/12+view.yaw;
    ctx.beginPath();ctx.moveTo(w/2,h/2);
    ctx.lineTo(w/2+r*Math.cos(angle),h/2-r*a*Math.sin(angle));ctx.stroke();
  }
  ctx.font='10px monospace';ctx.fillStyle='#91b5d6';
  let previous=0;
  for(const units of [.001,.01,.1,.2,.5,1,2,5,10,20,50,100,150,200]){
    const size=radius(units*au);
    if(size>r||size-previous<(view.scale==='log'?r*.18:45))continue;
    previous=size;
    ctx.beginPath();ctx.strokeStyle='#74c9fb47';
    ctx.ellipse(w/2,h/2,size,Math.abs(size*a),0,0,circle);ctx.stroke();
    ctx.fillText(units+' AU',w/2+size*.707+3,h/2-size*a*.707-3);
  }
  const [x,y]=project(home),[u,v]=project(craft.ship);
  ctx.strokeStyle='#50f0d9';ctx.lineWidth=1.5;ctx.setLineDash([5,4]);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.setLineDash([]);
  const dot=(x,y,n,color)=>{
    ctx.fillStyle=color;ctx.shadowBlur=12;ctx.shadowColor=color;
    ctx.beginPath();ctx.arc(x,y,n,0,circle);ctx.fill();ctx.shadowBlur=0;
  };
  if(pulse!=null)dot(x+pulse*(u-x),y+pulse*(v-y),3,'#fff');
  const occupied=[],hits=[];
  const visible=objects.filter(o=>distance(o.ship,center)<=extent);
  visible.sort((m,n)=>Number(n.id===id)-Number(m.id===id));
  for(const o of visible){
    const [x,y]=project(o.ship),active=o.id===id;
    const color=active?'#64ffe3':o.color||'#b1d8ff';
    if(o.id)hits.push({x,y,id:o.id});
    if(active){
      ctx.strokeStyle=color;ctx.beginPath();ctx.arc(x,y,10,0,circle);ctx.stroke();
    }
    dot(x,y,active?5:o.color?6:3.7,color);
    ctx.font=(active?'bold ':'')+(w<480?'11':'12')+'px monospace';
    const width=ctx.measureText(o.name).width+12;
    let placed=false;
    for(const dy of [0,-23,23,-46,46,-69,69,-92,92]){
      for(const dx of [14,-width-14]){
        const left=Math.min(w-width-4,Math.max(4,x+dx)),top=y+dy-10;
        if(top<36||top+20>h-36||occupied.some(([a,b,c])=>left<a+c+2&&left+width+2>a&&Math.abs(top-b)<22))continue;
        if(left<x+6&&left+width>x-6&&Math.abs(dy)<18)continue;
        if(visible.some(p=>{const [px,py]=project(p.ship);return px>left-5&&px<left+width+5&&py>top-5&&py<top+25;}))continue;
        occupied.push([left,top,width]);
        ctx.strokeStyle=color+'88';ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(left+width/2,top+10);ctx.stroke();
        ctx.fillStyle=active?'#0c383d':'#0b182b';ctx.fillRect(left,top,width,20);
        ctx.fillStyle=color;ctx.fillText(o.name,left+6,top+14);
        if(o.id)hits.push({left,top,width,id:o.id});
        placed=true;break;
      }
      if(placed)break;
    }
  }
  return hits;
}
