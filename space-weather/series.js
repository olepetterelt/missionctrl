import {minute,hour,stamp,observations} from './data.js';

export const metrics = [
  ['wind','Solar wind','km/s','#8fc9ff',0],
  ['density','Proton density','p/cm³','#ceabff',2],
  ['bz','Magnetic field · Bz','nT','#56dbbd',2],
  ['bt','Field strength · Bt','nT','#f2b469',2]
];
export function history(plasma,field,start,end){
  return metrics.map(([id,label,units,color,digits])=>{
    const points=observations((id==='wind'||id==='density'?plasma:field)||[],id,end)
      .filter(p=>p.time>=start&&p.time<=end);
    const values=points.map(p=>p.value);
    const max=Math.max(...values),min=Math.min(...values);
    return {id,label,units,color,digits,points,min,max};
  });
}
export function nearestSample(points,time){
  let lo=0,hi=points.length;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(points[mid].time<time)lo=mid+1;else hi=mid;
  }
  const after=points[lo],before=points[lo-1];
  const result=!before||after&&after.time-time<time-before.time?after:before;
  return result&&Math.abs(result.time-time)<=minute?result:null;
}
export function csv(series){
  const rows=new Map();
  for(const [i,{points}] of series.entries()){
    for(const p of points){
      if(!rows.has(p.time))rows.set(p.time,['','','','']);
      rows.get(p.time)[i]=p.value;
    }
  }
  return ['utc,wind_km_s,density_p_cm3,bz_gsm_nT,bt_nT',...[...rows].sort(([a],[b])=>a-b)
    .map(([time,cols])=>[new Date(time).toISOString(),...cols].join(','))].join('\r\n')+'\r\n';
}
export function bulletins(data,now){
  const reports=[];
  for(const row of data){
    if(typeof row?.message!=='string'||typeof row.issue_datetime!=='string')continue;
    const time=Date.parse(row.issue_datetime.replace(' ','T').replace(/Z$/,'')+'Z');
    if(!Number.isFinite(time)||time>now+minute)continue;
    const text=row.message.trim();
    const subject=text.split(/\r?\n/).map(x=>x.trim()).find(line=>/^(?:[A-Z -]+ )?(?:WATCH|WARNING|ALERT|SUMMARY)[: ]/i.test(line));
    const title=subject||row.product_id||'Bulletin';
    const type=title.match(/\b(Watch|Warning|Alert|Summary)\b/i)?.[1]?.toLowerCase()||'';
    reports.push({time,text,title,type});
  }
  return reports.sort((a,b)=>b.time-a.time);
}
export function rangeFor(mode,now){
  const today=Math.floor(now/(24*hour))*24*hour;
  const start=mode==='future'?today:today-7*24*hour;
  return {start,end:mode==='future'?today+3*24*hour:today};
}
export function describe(row){
  const end=row.time+3*hour;
  return stamp(row.time).slice(0,16)+'–'+stamp(end).slice(11,16)+' UTC · '+row.kind+' Kp '+row.kp.toFixed(2)+(row.level?' · NOAA '+row.level:'');
}
