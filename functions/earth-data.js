const day=86400000;
const categories={fire:'wildfires',storm:'severeStorms',volcano:'volcanoes'};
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
export async function onRequestGet({request}){
  const params=new URL(request.url).searchParams,layer=params.get('layer'),now=Date.now();
  const cloud=layer==='cloud',quake=layer==='quake';
  const invalid=()=>new Response('Invalid layer or date',{status:400});
  let url;
  if(cloud){
    const date=params.get('date'),tile=params.get('tile'),time=Date.parse(date);
    if(!/^[01]$/.test(tile)||!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date||
      time>=Math.floor(now/day)*day||time<(Math.floor(now/day)-7)*day)return invalid();
    url='https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/MODIS_Aqua_Cloud_Fraction_Day/default/'+date+'/2km/0/0/'+tile+'.png';
  }else if(quake)url='https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson';
  else if(Object.hasOwn(categories,layer))url='https://eonet.gsfc.nasa.gov/api/v3/events?category='+categories[layer]+'&limit=60&status=all';
  else return invalid();
  const ttl=quake?180:1800,headers={'Cache-Control':'public, max-age='+ttl};
  try{
    const res=await fetch(url,{signal:AbortSignal.timeout(cloud?11000:6000),cf:{cacheEverything:true,cacheTtl:ttl}});
    if(!res.ok)throw Error();
    if(cloud){
      if(!res.headers.get('Content-Type')?.startsWith('image/png'))throw Error();
      return new Response(res.body,{headers:{...headers,'Content-Type':'image/png'}});
    }
    const data=await res.json();
    const events=observations(layer,data,now).sort((a,b)=>b.points.at(-1).time-a.points.at(-1).time);
    return Response.json({events,generated:quake?data.metadata.generated:null},{headers});
  }catch{return new Response('Observations unavailable',{status:502,headers:{'Cache-Control':'no-store'}});}
}
