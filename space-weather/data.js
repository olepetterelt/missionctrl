import {utc,origin} from '../solar-observatory/data.js';

export const minute=60000,hour=3600000;
export const sources={
  scales:'/products/noaa-scales.json',
  forecast:'/products/noaa-planetary-k-index-forecast.json',
  plasma:'/json/rtsw/rtsw_wind_1m.json',
  field:'/json/rtsw/rtsw_mag_1m.json',
  alerts:'/products/alerts.json'
};
export const hazards={G:'Geomagnetic storms',R:'Radio blackouts',S:'Solar radiation storms'};
const number=value=>typeof value==='number'||typeof value==='string'&&value.trim()!==''?Number(value):NaN;
const scale=value=>Number.isInteger(number(value))&&+value>=0&&+value<=5?+value:null;
const prob=value=>number(value)>=0&&+value<=100?+value:null;
export const stamp=time=>new Date(time).toISOString().slice(0,16).replace('T',' ')+' UTC';
export function recent(time,now=Date.now(),limit=15*minute){
  return Number.isFinite(time)&&time<=now+minute&&time>=now-limit;
}
export function scales(data){
  const result={};
  for(const key of [-1,0,1,2,3]){
    const row=data?.[key];
    if(!row)continue;
    const time=utc(row.DateStamp+'T'+row.TimeStamp);
    if(!Number.isFinite(time))continue;
    const item={time,G:scale(row.G?.Scale),R:scale(row.R?.Scale),S:scale(row.S?.Scale),
      minor:prob(row.R?.MinorProb),major:prob(row.R?.MajorProb),radiation:prob(row.S?.Prob)};
    if([item.G,item.R,item.S,item.minor,item.major,item.radiation].some(v=>v!==null))result[key]=item;
  }
  if(!result[0]||['G','R','S'].every(k=>result[0][k]==null))throw Error('Missing current scales');
  return result;
}
export function observations(data,type,now=Date.now()){
  const key={wind:'proton_speed',density:'proton_density',bz:'bz_gsm',bt:'bt'}[type];
  const points=new Map();
  for(const row of data){
    if(row?.active!==true)continue;
    const time=utc(row.time_tag),value=number(row[key]);
    if(!recent(time,now,24*hour)||!Number.isFinite(value))continue;
    if(type==='wind'&&!(value>0&&value<5000))continue;
    if(Math.abs(value)>=9999 || (type!=='bz'&&value<0))continue;
    points.set(time,{time,value,source:row.source});
  }
  return [...points.values()].sort((a,b)=>a.time-b.time);
}
export function intervals(data){
  const points=new Map();
  for(const row of data){
    const time=utc(row?.time_tag),kp=number(row?.kp);
    if(!Number.isFinite(time)||!(kp>=0&&kp<=9)||!['observed','estimated','predicted'].includes(row.observed))continue;
    points.set(time,{time,kp,kind:row.observed,level:/^G[1-5]$/.test(row.noaa_scale)?row.noaa_scale:null});
  }
  return [...points.values()].sort((a,b)=>a.time-b.time);
}
export function kpSamples(data,now=Date.now()){
  return data.map(row=>({time:utc(row?.time_tag),value:number(row?.estimated_kp??row?.kp_index)}))
    .filter(r=>recent(r.time,now,24*hour)&&r.value>=0&&r.value<=9)
    .sort((a,b)=>a.time-b.time);
}
export async function download(key){
  const res=await fetch(origin+sources[key],{signal:AbortSignal.timeout(11000)});
  if(!res.ok)throw Error('NOAA unavailable');
  const data=await res.json();
  if(key==='scales')return scales(data);
  if(!Array.isArray(data))throw Error('Invalid NOAA data');
  if(key==='forecast')return intervals(data);
  return data;
}

// The shared banner, dashboard and full page can request the same report together.
let pending,requested=0;
export function currentScales(){
  if(!pending||Date.now()-requested>60000){
    requested=Date.now();
    pending=download('scales').catch(e=>{pending=null;throw e;});
  }
  return pending;
}
export function alertText(report,now=Date.now()){
  if(!report||!recent(report.time,now,30*minute))return '';
  const active=Object.keys(hazards).filter(k=>report[k]>0).map(k=>hazards[k]+' '+k+report[k]);
  return active.length?'NOAA · '+active.join(' · ')+' · '+stamp(report.time).slice(11)+' · View effects →':'';
}
