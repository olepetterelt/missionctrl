import {windowFor} from './windows.js';
export const hour=3600000;
export function grid(place){
  if(!place||!Number.isFinite(place.lat)||Math.abs(place.lat)>90||!Number.isFinite(place.lon)||Math.abs(place.lon)>180)return '';
  return new URLSearchParams({lat:place.lat.toFixed(1),lon:place.lon.toFixed(1)}).toString();
}
export function outlook(rows,now,place,target,math){
  const start=Math.ceil(now/hour)*hour;
  const sky=[0,24].flatMap(n=>windowFor(start+n*hour,place,target,math).states);
  const byTime=new Map(rows.map(row=>[row.time,row]));
  return Array.from({length:48},(_,i)=>{
    const time=start+i*hour;
    return {time,forecast:byTime.get(time),open:sky.slice(6*i,6*i+6).map(v=>v==='open')};
  });
}
// Keep the strongest continuous run of ten-minute samples. Never bridge missing forecasts.
export function bestWindow(slots,limit,dry){
  let best,run;
  for(const {time,forecast,open} of slots){
    for(let i=0;i<open.length;i++){
      const t=time+i*600000;
      if(!open[i]||!Number.isFinite(forecast?.cloud)||forecast.cloud>limit||(dry&&forecast.rain!==0)){
        run=null;continue;
      }
      if(!run||run.end!==t)run={start:t,peakCloud:0};
      run.end=t+600000;
      run.peakCloud=Math.max(run.peakCloud,forecast.cloud);
      if(!best||run.end-run.start>best.end-best.start)best=run;
    }
  }
  return best;
}
