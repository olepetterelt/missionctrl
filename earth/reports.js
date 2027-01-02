const day=86400000;
export const categories={fire:'wildfires',storm:'severeStorms',volcano:'volcanoes'};
const validPoint=([x,y]=[])=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=180&&Math.abs(y)<=90;
export function observations(layer,data,now){
  if(layer==='quake'){
    const generated=data.metadata?.generated;
    if(!Number.isFinite(generated)||generated>now+300000)throw Error('Invalid USGS timestamp');
    return data.features.flatMap(({geometry:g,properties:p})=>{
      if(g?.type!=='Point'||!validPoint(g.coordinates)||!Number.isFinite(p?.mag)||p.mag<2.5||
        !Number.isFinite(p.time)||p.time>generated||p.time<generated-day)return [];
      const [lon,lat,depth]=g.coordinates;
      return [{title:'M'+p.mag.toFixed(1)+' · '+String(p.place||'Earthquake').slice(0,100),depth,mag:p.mag,
        url:/^https:\/\/earthquake\.usgs\.gov\//.test(p.url)?p.url:null,points:[{lon,lat,time:p.time}]}];
    });
  }
  return data.events.slice(0,60).flatMap(event=>{
    if(!event.categories?.some(c=>c.id===categories[layer])||!Array.isArray(event.geometry))return [];
    const points=event.geometry.flatMap(g=>{
      const time=Date.parse(g.date);
      if(g.type!=='Point'||!validPoint(g.coordinates)||!Number.isFinite(time)||time>now)return [];
      return [{time,lon:g.coordinates[0],lat:g.coordinates[1]}];
    }).sort((a,b)=>a.time-b.time).slice(-500);
    if(!points.length)return [];
    return [{title:String(event.title).slice(0,100),points,url:/^EONET_\d+$/.test(event.id)?
      'https://eonet.gsfc.nasa.gov/api/v3/events/'+event.id:'https://eonet.gsfc.nasa.gov/'}];
  });
}

export function eonetUrl(layer){
  if(!Object.hasOwn(categories,layer))throw Error('Unknown EONET category');
  return 'https://eonet.gsfc.nasa.gov/api/v3/events?category='+categories[layer]+'&limit=60&status=all';
}
export async function fetchReports(layer){
  if(layer==='quake'){
    const response=await fetch('/earth-data?layer=quake',{signal:AbortSignal.timeout(7500)});
    if(!response.ok)throw Error();
    return response.json();
  }
  const url=eonetUrl(layer);
  try{
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
    if(!response.ok)throw Error();
    return {events:observations(layer,await response.json(),Date.now())};
  }catch{
    const backup=await fetch('/earth/'+layer+'.json');
    if(!backup.ok)throw Error();
    return {...await backup.json(),saved:true};
  }
}
