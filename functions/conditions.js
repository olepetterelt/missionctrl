// A rounded, public forecast grid. Do not forward the visitor's request headers or place name.
const hour=3600000;
const valid=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const value=(n,min,max)=>valid(n,min,max)?n:null;
function coord(text,limit){
  if(!text||!/^[-]?\d{1,3}(?:\.\d)?$/.test(text)||Math.abs(Number(text))>limit)return null;
  return Number(text).toFixed(1);
}
export function extractForecast(payload,now){
  const {meta,timeseries}=payload?.properties??{};
  const updated=Date.parse(meta?.updated_at);
  const units=meta?.units;
  if(!valid(updated,now-12*hour,now+60000)||units?.cloud_area_fraction!=='%'||!Array.isArray(timeseries))return null;
  const samples=new Map();
  for(const point of timeseries){
    const time=Date.parse(point?.time);
    const d=point?.data?.instant?.details;
    if(!valid(time,now-hour,now+49*hour)||time%hour!==0||!valid(d?.cloud_area_fraction,0,100))continue;
    samples.set(time,{time,cloud:d.cloud_area_fraction,
      temp:units.air_temperature==='celsius'?value(d.air_temperature,-110,70):null,
      wind:units.wind_speed==='m/s'?value(d.wind_speed,0,180):null,
      rain:units.precipitation_amount==='mm'?value(point.data.next_1_hours?.details?.precipitation_amount,0,1000):null});
  }
  if(![...samples.keys()].some(t=>t>=now))return null;
  return {updated,rows:[...samples.values()].sort((a,b)=>a.time-b.time)};
}
export async function onRequestGet({request,waitUntil}){
  const url=new URL(request.url);
  const lat=coord(url.searchParams.get('lat'),90),lon=coord(url.searchParams.get('lon'),180);
  if(!lat||!lon)return Response.json({error:'Use coordinates rounded to tenths of a degree.'},{status:400});
  const query=new URLSearchParams({lat,lon});
  const cache=globalThis.caches?.default;
  const key=new Request(new URL('/conditions?'+query,url.origin));
  const cached=await cache?.match(key).catch(()=>null);
  if(cached)return cached;
  try{
    const upstream=await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?'+query,{
      headers:{'User-Agent':'MissionCtrl.no/1.0 https://github.com/olepetterelt/missionctrl',Accept:'application/json'},
      signal:AbortSignal.timeout(9000)
    });
    if(!upstream.ok)throw Error('Forecast unavailable');
    const data=extractForecast(await upstream.json(),Date.now());
    if(!data)throw Error('No usable forecast');
    const until=Date.parse(upstream.headers.get('Expires'));
    const ttl=Number.isFinite(until)?Math.max(60,Math.ceil((until-Date.now())/1000)):1800;
    const response=Response.json(data,{headers:{'Cache-Control':'public, max-age='+ttl}});
    if(cache)waitUntil(cache.put(key,response.clone()).catch(()=>{}));
    return response;
  }catch{
    const failed=Response.json({error:'Forecast unavailable'},{status:503,headers:{'Cache-Control':'public, max-age=120'}});
    if(cache)waitUntil(cache.put(key,failed.clone()).catch(()=>{}));
    return failed;
  }
}
