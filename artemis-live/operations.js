import {eventTitle} from './schedule.js';

export const partList=[
  ['Orion','4 crew','The crew module sits above the service module. During ascent a protective shroud and escape tower cover the capsule. Orion stays off the rocket during the tanking test.'],
  ['Upper stage','Flight configuration','Above the core stage, the upper stage provides propulsion after separation. The test stack ends at the top of the core stage.'],
  ['Oxygen tank','LOX · upper tank','Liquid oxygen supplies the oxidizer for all four engines. During the rehearsal, replenishment stops at T−4 minutes and pressurization follows at T−2:50.'],
  ['Hydrogen tank','LH₂ · lower tank','Liquid hydrogen is the fuel. Teams test the redesigned ground connections while the tank is cold and under pressure. Replenishment stops at T−6 minutes.'],
  ['Solid boosters','2 boosters','Two solid rocket boosters flank the core. They provide most of the thrust at liftoff. Neither booster ignites during this test.'],
  ['RS-25 engines','4 engines','Four engines at the base burn hydrogen and oxygen. Ground crews prepare them for flight conditions but the rehearsal cuts off before ignition.']
];
export const sequenceParts=[3,3,3,3,2,2,2,5,5,5,5];

export function advisory(info,now){
  const x=info.launch;
  if(x?.stale)return 'Saved launch schedule · Confirm any changes with NASA.';
  if(x?.row.status?.id===5||x?.row.status?.abbrev==='Hold')
    return 'Launch on hold · A new countdown needs a confirmed Go status and a future target. Check NASA for the reason and restart time.';
  if(info.go&&Date.parse(x.row.net)<=now)
    return 'The launch target has passed. Waiting for a flight status report.';
  if(info.clock?.launch)return 'Time to the published target. NASA’s countdown can pause for holds.';
  return '';
}

export function logRows(posts,events,now){
  const entries=new Map();
  for(const row of posts){
    if(!Number.isFinite(row.date)||row.date>now||!/^https:\/\/www\.nasa\.gov\//.test(row.href))continue;
    entries.set(row.href,{...row,source:'NASA'});
  }
  const rows=[...entries.values()].sort((a,b)=>b.date-a.date).slice(0,10);
  if(!events?.stale&&events?.updatedAt<=now+60000&&now-events.updatedAt<=7200000){
    const upcoming=events.data.filter(e=>/\bArtemis\s+(III|3)\b/i.test(e.name)&&
      ['Minute','Second'].includes(e.precision)&&Date.parse(e.date)>now)
      .map(e=>({date:Date.parse(e.date),title:eventTitle(e),source:'Scheduled',href:'https://www.nasa.gov/live/'}))
      .sort((a,b)=>a.date-b.date);
    return [...upcoming.slice(0,2),...rows];
  }
  return rows;
}
