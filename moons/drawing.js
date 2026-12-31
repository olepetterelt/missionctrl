import {texture,globe} from '../orbit-lab/drawing.js?v=moons1';
import {worlds} from '../orbit-lab/physics.js?v=moons1';
import {project} from './model.js';

const tau=2*Math.PI;
const circles=(ctx,x,y,r,color)=>{
  ctx.fillStyle=color;
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
};
const sprites=new Map();
function surface(name,tilt,repaint){
  const image=texture(name);
  if(!image.complete||!image.naturalWidth){
    if(!image.complete)image.onload=repaint;
    return;
  }
  const angle=Math.round(tilt/4)*4;
  if(sprites.get(name)?.angle!==angle){
    sprites.set(name,{angle,body:globe(image,320,angle*tau/360)});
  }
  return sprites.get(name).body;
}
function ring(ctx,x,y,r,tilt,front){
  const top=front?0:Math.PI,ratio=Math.max(.005,Math.sin(tilt*tau/360));
  ctx.save();ctx.translate(x,y);ctx.scale(1,ratio);
  for(const [factor,width,c] of [[1.35,.28,'#c6a87c77'],[1.73,.46,'#e2cdaead'],[2.18,.27,'#aa946fc9']]){
    ctx.lineWidth=r*width;ctx.strokeStyle=c;ctx.beginPath();
    ctx.arc(0,0,r*factor,top,top+Math.PI);ctx.stroke();
  }
  ctx.restore();
}

// Cache the projected tracks and textured planet while time is playing.
export function paintSky(canvas,moons,chosen,view,repaint){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  const dpr=Math.min(2,devicePixelRatio||1);
  const cx=width/2,cy=height/2;
  const base=document.createElement('canvas');
  canvas.width=base.width=width*dpr;canvas.height=base.height=height*dpr;
  const ctx=base.getContext('2d'),front=canvas.getContext('2d');
  ctx.scale(dpr,dpr);
  const {parent,tilt,angle,physical,focus}=view;
  const [radius,,color]=worlds[parent];
  const extent=Math.max(...(focus?[chosen]:moons).map(m=>m.a*(1+m.e)));
  const paths=moons.map(m=>({m,line:m.path.map(p=>project(p,angle,tilt))}));
  const maxY=Math.max(...paths.filter(p=>!focus||p.m===chosen).flatMap(p=>p.line.map(q=>Math.abs(q.y))),radius*(parent==='Saturn'?2.4:1));
  const scale=Math.min((cx-28)/extent,(cy-30)/maxY);
  const planetRadius=radius*scale;
  const haze=ctx.createRadialGradient(cx,cy,0,cx,cy,width*.72);
  haze.addColorStop(0,'#102339');haze.addColorStop(.62,'#081320');haze.addColorStop(1,'#050a12');
  ctx.fillStyle=haze;ctx.fillRect(0,0,width,height);
  for(let i=1;i<240;i++)circles(ctx,width*(i*.85714%1+i*.16137%1)%width,height*(i*i*.3491%1),i%6?.45:.85,'#c1ddff70');
  function track(near){
    for(const {m,line} of paths){
      ctx.lineWidth=m===chosen?1.65:1;
      ctx.strokeStyle=m===chosen?(near?'#7fcbff':'#518bc3'):(near?'#4e6885':'#364960');
      ctx.beginPath();
      for(let j=1;j<line.length;j++){
        const p=line[j],q=line[j-1];
        if((p.depth+q.depth>=0)!==near)continue;
        ctx.moveTo(cx+q.x*scale,cy+q.y*scale);ctx.lineTo(cx+p.x*scale,cy+p.y*scale);
      }
      ctx.stroke();
    }
  }
  track(false);
  if(parent==='Saturn')ring(ctx,cx,cy,planetRadius,tilt,false);
  const disk=surface(parent,tilt,repaint);
  ctx.shadowColor='#89bbff70';ctx.shadowBlur=12;
  circles(ctx,cx,cy,planetRadius,color);
  ctx.shadowBlur=0;
  if(disk)ctx.drawImage(disk,cx-planetRadius,cy-planetRadius,2*planetRadius,2*planetRadius);
  if(parent==='Saturn')ring(ctx,cx,cy,planetRadius,tilt,true);
  track(true);
  const power=10**Math.floor(Math.log10(width*.24/scale));
  const unit=power*([5,2,1].find(a=>power*a*scale<=width*.24)||1);
  ctx.fillStyle='#9cb7d4';ctx.font='11px monospace';
  ctx.fillText(unit.toLocaleString('en-US')+' km',14,height-17);
  ctx.fillRect(14,height-11,unit*scale,1);
  ctx.fillText('SIMULATION',14,20);
  ctx.textAlign='right';ctx.fillText('TILT '+tilt+'°',width-14,20);
  let markers=[];
  return {
    pick(x,y){return markers.map(p=>({...p,d:Math.hypot(x-p.x,y-p.y)}))
      .filter(p=>p.d<=Math.max(p.r+6,15)).sort((a,b)=>a.d-b.d)[0]?.m;},
    draw(seconds){
      front.resetTransform();front.drawImage(base,0,0);front.scale(dpr,dpr);
      markers=[];
      for(const m of moons){
        const p=project(m.at(seconds),angle,tilt);
        const x=cx+p.x*scale,y=cy+p.y*scale;
        if(x<0||x>width||y<0||y>height)continue;
        const r=physical?m.radius*scale:Math.max(m.radius*scale,4+Math.sqrt(m.radius/2600)*3);
        if(p.depth<0&&Math.hypot(p.x,p.y)<radius){
          if(m===chosen){
            front.fillStyle='#e8d099';front.font='12px system-ui';front.textAlign='right';
            front.fillText(m.name+' behind '+parent,width-12,height-12);
          }
          continue;
        }
        markers.push({x,y,m,r});
        if(m===chosen){
          front.beginPath();front.arc(x,y,r+5,0,tau);front.lineWidth=1.5;front.strokeStyle='#82ccff';front.stroke();
        }
        const fill=front.createRadialGradient(x-r*.35,y-r*.35,0,x,y,r);
        fill.addColorStop(0,'#fff');fill.addColorStop(.45,m.color);fill.addColorStop(1,'#354559');
        circles(front,x,y,r,fill);
      }
      const labels=[];
      front.textAlign='left';
      for(const {x,y,m,r} of [...markers].sort((a,b)=>Number(b.m===chosen)-Number(a.m===chosen))){
        const active=m===chosen;
        front.font=(active?'bold ':'')+'12px system-ui';
        const w=front.measureText(m.name).width+12;
        const left=Math.max(4,Math.min(width-w-4,x-w/2));
        const top=[y-r-29,y+r+10].find(t=>t>0&&t<height-21&&
          !labels.some(b=>left<b.x+b.w&&left+w>b.x&&Math.abs(t-b.y)<23)&&
          !markers.some(p=>p.m!==m&&p.x>left-6&&p.x<left+w+6&&p.y>t-6&&p.y<t+25));
        if(top==null&&!active)continue;
        const v=top??Math.max(2,Math.min(y-30,height-20));
        labels.push({x:left,y:v,w});
        front.fillStyle=active?'#18436b':'#08131ddf';front.fillRect(left,v,w,19);
        front.fillStyle=active?'#f0f8ff':'#bfd2e6';front.fillText(m.name,left+6,v+14);
      }
    }
  };
}
