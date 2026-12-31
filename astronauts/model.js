import {people} from './people.js';
const norm=value=>value.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'');
const timeInDays=p=>p.totalDays==='108 min'?108/1440:Number(String(p.totalDays).replace('~',''));
const rankings={
  name:(a,b)=>a.name.localeCompare(b.name),
  time:(a,b)=>timeInDays(b)-timeInDays(a),
  eva:(a,b)=>(b.evas??-1)-(a.evas??-1),
  flights:(a,b)=>b.flights.length-a.flights.length
};
export const byName=name=>people.find(p=>p.name===name);
export function profiles(group,query,sort){
  const matches=people.filter(p=>{
    if(group==='artemis'?!p.craft.startsWith('Artemis'):group==='expedition'?p.craft!=='Expedition 75':group&&p.tag!==group)return false;
    return norm([p.name,p.country,p.agency,p.craft,p.role,p.assignment,...p.flights.flatMap(f=>[f.mission,f.vehicle,f.year])].join(' ')).includes(norm(query));
  });
  return Object.hasOwn(rankings,sort)?matches.sort(rankings[sort]):matches;
}
export const time=value=>typeof value==='string'&&value.includes(' ')?value:value+' d';
export const facts=p=>[['Flights',p.flights.length],['Time',time(p.totalDays)],['Spacewalks',p.evas??'—']];
export function comparison(params){
  return [...new Set(['a','b'].map(k=>byName(params.get(k))).filter(Boolean))];
}
