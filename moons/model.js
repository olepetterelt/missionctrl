import {catalog} from './catalog.js';
import {kepler,worlds} from '../orbit-lab/physics.js?v=moons1';

const rad=Math.PI/180;
export const parents=[...new Set(catalog.map(m=>m.parent))];
export const day=86400;
export function system(parent){
  return catalog.filter(m=>m.parent===parent).map(m=>{
    const [radius,gm]=worlds[m.parent];
    const {a,e}=m;
    const b=a*Math.sqrt(1-e*e);
    const {state,period}=kepler(a,b,e,gm+m.gm,radius);
    const w=m.argument*rad,n=m.node*rad,i=m.inclination*rad;
    // Rotate each ellipse from its perifocal axes to a shared reference plane.
    function orient(x,y){
      const u=x*Math.cos(w)-y*Math.sin(w);
      const v=x*Math.sin(w)+y*Math.cos(w);
      return {x:u*Math.cos(n)-v*Math.cos(i)*Math.sin(n),
        y:u*Math.sin(n)+v*Math.cos(i)*Math.cos(n),z:v*Math.sin(i)};
    }
    const path=Array.from({length:241},(_,k)=>{
      const E=k*Math.PI/120;
      return orient(a*(Math.cos(E)-e),b*Math.sin(E));
    });
    function at(seconds){
      const s=state(seconds/period+m.anomaly/360);
      const distance=s.altitude+radius;
      return {...orient(s.x,s.y),speed:s.speed,distance,delay:distance/299792.458};
    }
    return {...m,path,at,period,gravity:m.gm*1000/m.radius**2};
  });
}
export function project(p,angle,elevation){
  const a=angle*rad,b=elevation*rad;
  const across=p.x*Math.cos(a)-p.y*Math.sin(a),along=p.x*Math.sin(a)+p.y*Math.cos(a);
  return {x:across,y:-along*Math.sin(b)-p.z*Math.cos(b),depth:-along*Math.cos(b)+p.z*Math.sin(b)};
}
export function selection(params){
  const requested=catalog.find(m=>m.name===params.get('moon'));
  const parent=requested?.parent||(parents.includes(params.get('planet'))?params.get('planet'):'Jupiter');
  const moon=requested?.name||(parent==='Jupiter'?'Europa':parent==='Saturn'?'Titan':parent==='Neptune'?'Triton':catalog.find(m=>m.parent===parent).name);
  const num=(key,min,max,fallback)=>{
    const v=Number(params.get(key));
    return params.get(key)&&Number.isFinite(v)&&v>=min&&v<=max?v:fallback;
  };
  return {parent,moon,angle:num('angle',0,360,15),tilt:num('tilt',0,90,32),
    days:num('days',0,400,0),physical:params.get('size')==='true',focus:params.get('fit')==='moon'};
}
