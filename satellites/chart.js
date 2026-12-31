import {pointing} from '../deep-space/metrics.js';
import {bearing} from './prediction.js';

export function drawChart(canvas,pass,index){
  const c=canvas.getContext('2d'),half=canvas.width/2,r=half-45;
  const xy=point=>{
    const [x,y]=pointing(point.az,point.el);
    return [half-r*x,half+r*y]; // Sky viewed from below, east to the left.
  };
  const circle=(x,y,radius,color,fill=false)=>{
    c.beginPath();c.arc(x,y,radius,0,Math.PI*2);
    if(fill){c.fillStyle=color;c.fill();}else{c.strokeStyle=color;c.stroke();}
  };
  c.clearRect(0,0,canvas.width,canvas.height);
  const gradient=c.createRadialGradient(half,half,0,half,half,r);
  gradient.addColorStop(0,'#18364c');gradient.addColorStop(1,'#07111e');
  circle(half,half,r,gradient,true);
  c.lineWidth=2;
  for(const ring of [1,2/3,1/3])circle(half,half,r*ring,'#345069');
  c.strokeStyle='#2d4259';c.beginPath();
  for(let angle=0;angle<360;angle+=45){
    const edge=xy({az:angle,el:0});
    c.moveTo(half,half);c.lineTo(...edge);
  }
  c.stroke();
  c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#c2defa';c.font='bold 26px monospace';
  for(let az=0;az<360;az+=90)c.fillText(bearing(az),...xy({az,el:-7}));
  c.fillStyle='#9ab5ca';c.font='22px monospace';
  for(const el of [30,60])c.fillText(el+'°',half+25,half-r*(90-el)/90+16);
  c.lineCap='round';c.lineWidth=6;
  const path=pass.points;
  for(let i=1;i<path.length;i++){
    const point=path[i];
    const green=pass.windows.some(w=>point.time>w.start&&point.time<=w.end);
    c.strokeStyle=green?'#54e4bd':point.light?'#74baff':'#9b96c7';
    c.beginPath();c.moveTo(...xy(path[i-1]));c.lineTo(...xy(point));c.stroke();
  }
  c.lineWidth=4;
  circle(...xy(path[0]),9,'#081321',true);circle(...xy(path[0]),9,'#deefff');
  const [x,y]=xy(path.at(-1));c.fillStyle='#deefff';c.fillRect(x-8,y-8,16,16);
  const marker=xy(path[index]);
  circle(...marker,19,'#ffcb5c44',true);circle(...marker,10,'#ffcd65',true);circle(...marker,11,'#382810');
}
