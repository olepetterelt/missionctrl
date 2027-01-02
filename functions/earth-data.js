import {categories,eonetUrl,observations} from '../earth/reports.js';
const day=86400000;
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
  else if(Object.hasOwn(categories,layer))url=eonetUrl(layer);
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
