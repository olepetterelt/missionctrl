import {upcoming} from '../near-earth-objects/distances.js';

export const monitors={
  artemis:['Artemis III','/artemis/?flight=III'],
  voyager:['Voyager 1','/deep-space/?craft=-31#delay-tool'],
  hazards:['NOAA storm scales','/space-weather/'],
  flyby:['Next flyby','/near-earth-objects/'],
  crew:['People in orbit','/space-stations/'],
  journal:['My next observation','/observing-calendar/#session-log'],
  launches:['Saved launches','/launches/'],
  mars:['Mars signal','/deep-space/?craft=499#delay-tool'],
  webb:['James Webb','/deep-space/?craft=-170#delay-tool']
};
export const defaults=['artemis','voyager','hazards','flyby'];
export function chosen(value){
  return Array.isArray(value)&&value.length<=4&&new Set(value).size===value.length&&
    value.every(k=>typeof k==='string'&&Object.hasOwn(monitors,k))?value:defaults;
}
export function arrival(ms){
  const seconds=Math.max(0,Math.ceil(ms/1000));
  const days=Math.floor(seconds/86400);
  return (days?days+'d ':'')+[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':');
}
export function flybys(rows,now){
  return upcoming(rows,now).filter(r=>typeof r.name==='string'&&r.name).sort((a,b)=>a.when-b.when);
}
export function nextPlan(rows,now){
  return rows.filter(r=>r?.status==='Planned'&&Number.isFinite(r.time)&&r.time>=now&&typeof r.target==='string')
    .sort((a,b)=>a.time-b.time)[0];
}
export function nextSaved(saved,rows,now){
  const ids=new Set(saved.filter(Array.isArray).map(r=>r[0]));
  return rows.filter(r=>ids.has(r.id)&&Date.parse(r.net)>now&&
    !['Success','Deployed','Failure','Partial Failure','In Flight'].includes(r.status?.abbrev))
    .sort((a,b)=>Date.parse(a.net)-Date.parse(b.net))[0];
}
