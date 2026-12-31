// Kennedy Space Center and Cape Canaveral. Only expose observations, never infer launch readiness.
const valid=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const measurement=(n,min,max)=>valid(n,min,max)?n:null;
export function observation(rows,now){
  if(!Array.isArray(rows))return null;
  const reports=rows.filter(r=>['KTTS','KXMR'].includes(r?.icaoId)
    &&valid(r.obsTime,(now-6*3600000)/1000,(now+60000)/1000)
    &&[r.temp,r.wspd,r.altim].some(Number.isFinite))
    .sort((a,b)=>b.obsTime-a.obsTime);
  const r=reports.find(row=>row.icaoId==='KTTS'&&row.obsTime*1000>=now-5400000)??reports[0];
  if(!r)return null;
  return {
    station:r.icaoId,time:r.obsTime*1000,
    temperature:measurement(r.temp,-70,65),dew:measurement(r.dewp,-80,65),
    heading:r.wdir==='VRB'?'VRB':measurement(r.wdir,0,360),
    wind:measurement(r.wspd,0,250),gust:measurement(r.wgst,0,300),
    visibility:/^\d{1,3}(\.\d+)?\+?$/.test(String(r.visib))?String(r.visib):null,
    pressure:measurement(r.altim,850,1100),
    cover:/^(CLR|SKC|FEW|SCT|BKN|OVC|VV)$/.test(r.cover)?r.cover:null,
    raw:typeof r.rawOb==='string'?r.rawOb.slice(0,500):''
  };
}
export async function onRequestGet({request,waitUntil}){
  const key=new Request(new URL('/pad-weather',request.url));
  const cache=globalThis.caches?.default;
  const hit=await cache?.match(key).catch(()=>null);
  if(hit)return hit;
  let report;
  try{
    const res=await fetch('https://aviationweather.gov/api/data/metar?ids=KTTS,KXMR&format=json',{
      headers:{'User-Agent':'MissionCtrl.no/1.0 https://github.com/olepetterelt/missionctrl',Accept:'application/json'},
      signal:AbortSignal.timeout(8000)
    });
    if(res.ok)report=observation(await res.json(),Date.now());
  }catch{}
  const response=Response.json(report||{error:'Observation unavailable'},{
    status:report?200:503,headers:{'Cache-Control':'public, max-age='+(report?300:90)}});
  if(cache)waitUntil(cache.put(key,response.clone()).catch(()=>{}));
  return response;
}
