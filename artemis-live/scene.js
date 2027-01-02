import {$} from '../labs/common.js';

// Orthographic, Z-sorted facets in vehicle coordinates. The camera orbits the docking axis.
const canvas=$('scene'),ctx=canvas.getContext('2d'),mode=$('scene-mode'),progress=$('progress'),angle=$('angle');
const notes=[
  'Orion closes on a side port of Blue Moon. After docking, the crew plans to enter the test vehicle and check its cabin systems.',
  'The second rendezvous brings Orion to the nose of Starship. The astronauts remain in Orion during the docking test.',
  'The service module has separated. Orion enters heat shield first, using atmospheric drag to slow the capsule.',
  'Three main parachutes slow the crew module before recovery in the Pacific Ocean.'
];
const turn=Math.PI*2;
const steel='#b0c1d4',white='#dde9f5',black='#29394e',gold='#de9d51',blue='#4879c7';
let faces=[],yaw,pitch=.24;
function project([x,y,z]){
  const depth=z*Math.cos(yaw)-x*Math.sin(yaw);
  return [x*Math.cos(yaw)+z*Math.sin(yaw),y*Math.cos(pitch)-depth*Math.sin(pitch),y*Math.sin(pitch)+depth*Math.cos(pitch)];
}
function facet(points,color,shade=1,wire=false){
  const pts=points.map(project);
  const rgb=[1,3,5].map(i=>Math.min(255,Math.round(parseInt(color.slice(i,i+2),16)*shade)));
  faces.push({pts,depth:pts.reduce((sum,p)=>sum+p[2],0)/pts.length,color:'rgb('+rgb.join(',')+')',wire});
}
// Truncated cones with axis along X (docking) or Y (vertical).
function shell(x,y,z,h,a,b,color,vertical=false,n=24){
  const point=(v,r,t)=>vertical?[x+r*Math.cos(t),y+v,z+r*Math.sin(t)]:[x+v,y+r*Math.cos(t),z+r*Math.sin(t)];
  const base=[],top=[];
  for(let i=0;i<n;i++){
    const t=i*turn/n,u=(i+1)*turn/n;
    base.push(point(0,a,t));top.push(point(h,b,t));
    facet([point(0,a,t),point(0,a,u),point(h,b,u),point(h,b,t)],color,.74-.27*Math.cos(t)+.22*Math.sin(t));
  }
  if(a)facet(base,color,.65);
  if(b)facet(top,color,.9);
}
function box(x,y,z,w,h,d,c){
  const pts=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2]);
  [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]].forEach((ids,i)=>facet(ids.map(j=>pts[j]),c,[.57,1,.72,.88,1.13,.52][i]));
}
function orion(x){
  shell(x-1.77,0,0,.22,.35,.35,black);
  shell(x-1.55,0,0,1.36,.48,1.05,white);
  shell(x-.19,0,0,.19,1.05,1.04,black);
  shell(x,0,0,1.42,.89,.89,steel);
  shell(x+.74,0,0,.35,.92,.92,black);
  shell(x+1.42,0,0,.5,.22,.42,black);
  for(const a of [-1,1])for(const b of [-1,1]){
    for(let k=0;k<3;k++){
      const r=1.06+k*.86;
      const edge=(l,w)=>[x+.86+w,a*l,b*l];
      facet([edge(r,-.48),edge(r,.48),edge(r+.81,.48),edge(r+.81,-.48)],blue,k%2?.88:1.1);
      facet([edge(r,0),edge(r+.81,0)],steel,1,true);
    }
    facet([[x+.86,0,0],[x+.86,a*1.08,b*1.08]],steel,1,true);
  }
}
function lander(){
  shell(-4,-1.32,0,2.35,1.18,1.18,white,true);
  shell(-4,-1.62,0,.3,.85,1.18,steel,true);
  shell(-4,.97,0,1.38,1.4,1.54,gold,true);
  shell(-4,2.28,0,.63,.35,.58,black,true);
  shell(-3,0,0,.48,.45,.45,black);
  for(const a of [-1,1])for(const b of [-1,1]){
    facet([[-4+a,.7,b],[-4+2*a,3,2*b],[-4+a,2,b]],steel,1,true);
    box(-4+2*a,3,2*b,.44,.08,.42,steel);
    box(-4+a,-1,b,.45,.61,.45,black);
  }
  box(-4,-1.94,0,1,.68,1,black);
}
function starship(){
  shell(-8.3,0,0,3.65,1.45,1.45,steel);
  shell(-4.65,0,0,2,1.45,.49,white);
  shell(-2.65,0,0,.13,.48,.48,black);
  for(let j=0;j<7;j++)shell(-8.15+.48*j,0,0,.033,1.46,1.46,black);
  for(const sign of [-1,1]){
    box(-5.7,sign*1.4,0,1.8,.72,.18,black);
    box(-5.7,sign*1.4,.1,1.65,.58,.04,blue);
  }
}
function recovery(i,t){
  const y=i===2?-1.7+3.8*t:1+1.6*t;
  shell(0,y-1,0,1.36,.46,1.05,white,true);
  shell(0,y+.36,0,.24,1.05,.9,black,true);
  shell(0,y-1.16,0,.16,.43,.43,black,true);
  if(i===2){
    for(let k=0;k<20;k++){
      const a=turn*k/20;
      facet([[Math.cos(a),y+.46,Math.sin(a)],[1.55*Math.cos(a),y-.69,1.55*Math.sin(a)],
        [2*Math.cos(a),y-1.6-2*Math.sin(Math.PI*t),2*Math.sin(a)]],'#ff9944',1,true);
    }
  }else for(let j=-1;j<=1;j++){
    const x=j*2.9,z=j===0?-1.5:0;
    for(let k=0;k<16;k++){
      const a=k*turn/16,b=(k+1)*turn/16;
      const rim=v=>[x+1.4*Math.cos(v),y-4.1,z+1.4*Math.sin(v)];
      facet([rim(a),rim(b),[x,y-5.45,z]],k%2?white:'#ff6437');
      if(k%3===0)facet([rim(a),[0,y-1,0]],steel,.9,true);
    }
  }
}
function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const ratio=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const i=mode.selectedIndex,t=+progress.value/100;
  yaw=+angle.value*Math.PI/180;
  const sky=ctx.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,i===3?'#31628c':'#040b17');
  sky.addColorStop(.75,i===3?'#97c6da':'#102541');
  sky.addColorStop(1,'#386c99');
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  if(i!==3)for(let k=1;k<130;k++){
    ctx.fillStyle=k%4?'#ffffff65':'#afcaff';ctx.fillRect((k*.613%1)*w,(k*k*.317%1)*h,1.15,1.15);
  }
  ctx.beginPath();ctx.arc(w/2,h*3.88,h*3.05,0,turn);
  ctx.fillStyle='#103961';ctx.fill();ctx.strokeStyle='#6cbae9';ctx.lineWidth=2;ctx.stroke();
  faces=[];
  if(i<2){
    if(!i)lander();else starship();
    orion(-.75+5*(1-t)**2);
  }else recovery(i,t);
  const scale=Math.min(w/(i===1?18:14),h/10);
  ctx.save();ctx.translate(w*.5+(i===1?scale:0),h*.51);ctx.scale(scale,scale);
  for(const {pts,color,wire} of faces.sort((a,b)=>a.depth-b.depth)){
    ctx.beginPath();
    for(const [x,y] of pts)ctx.lineTo(x,y);
    if(!wire){ctx.closePath();ctx.fillStyle=color;ctx.fill();}
    ctx.strokeStyle=wire?color:'#040a1438';ctx.lineWidth=(wire?1.15:.55)/scale;ctx.stroke();
  }
  ctx.restore();
  $('view-name').textContent='0'+(i+1)+' / 04   '+mode.value;
  $('scene-note').textContent=notes[i];
}
let timer;
function pause(){
  clearInterval(timer);timer=null;
  $('animate').textContent='Play sequence';
}
export function scene(i){
  pause();mode.selectedIndex=i;progress.value=38;draw();
}
$('animate').onclick=()=>{
  if(timer)return pause();
  if(+progress.value===100&&mode.selectedIndex===3){mode.selectedIndex=0;progress.value=0;}
  $('animate').textContent='Pause sequence';
  timer=setInterval(()=>{
    if(+progress.value===100){
      if(mode.selectedIndex===3)return pause();
      mode.selectedIndex++;progress.value=0;
    }else progress.stepUp();
    draw();
  },100);
};
let drag;
canvas.onpointerdown=e=>{drag=[e.clientX,+angle.value];canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(drag){angle.value=drag[1]+(e.clientX-drag[0])*.4;draw();}};
canvas.onlostpointercapture=()=>drag=null;
mode.onchange=()=>scene(mode.selectedIndex);
angle.oninput=draw;
progress.oninput=()=>{pause();draw();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
new ResizeObserver(draw).observe(canvas);
