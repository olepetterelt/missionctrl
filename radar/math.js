export const fleet=[
  [-31,'Voyager 1','VGR1','Interstellar space'],
  [-32,'Voyager 2','VGR2','Interstellar space'],
  [-98,'New Horizons','NHPC','Outer Solar System'],
  [-159,'Europa Clipper','EURC','Jupiter cruise'],
  [-49,'Lucy','LUCY','Trojan asteroid mission'],
  [-96,'Parker Solar Probe','SPP','Solar corona'],
  [-170,'Webb','JWST','Sun–Earth L2']
];
export const au=149597870.7,day=86400000,step=day/8;
export const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
export const end=table=>table.start+step*(table.xyz.length-1);
export function position(table,time){
  if(!table||!Number.isFinite(time)||time<table.start||time>end(table))return null;
  const n=(time-table.start)/step,i=Math.floor(n),f=n-i,p=table.xyz;
  if(f===0)return p[i];
  // Catmull-Rom with a linear interval at either boundary.
  return p[i].map((x,j)=>{
    const y=p[i+1][j];
    if(i===0||!p[i+2])return x+(y-x)*f;
    const a=p[i-1][j],b=p[i+2][j];
    return x+0.5*f*((y-a)+f*((2*a-5*x+4*y-b)+f*(3*(x-y)+b-a)));
  });
}
export function measure(table,earth,t){
  const ship=position(table,t),home=position(earth,t);
  if(!ship||!home)return null;
  const range=distance(ship,home);
  const a=Math.max(t-60000,table.start,earth.start),b=Math.min(t+60000,end(table),end(earth));
  const rangeAt=time=>distance(position(table,time),position(earth,time));
  return {ship,range,solar:Math.hypot(...ship),delay:range/299792.458,rate:b>a?(rangeAt(b)-rangeAt(a))*1000/(b-a):null};
}
