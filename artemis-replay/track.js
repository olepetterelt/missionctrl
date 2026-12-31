// JPL geometric positions in kilometres. Minute offsets are relative to the first vector.
export const missions={
  II:{
    launch:'2026-04-01T22:35:12Z',return:'2026-04-11T00:07Z',ship:'Orion Integrity',crew:'4 aboard',id:-1024,
    link:'https://www.nasa.gov/news-release/nasa-welcomes-record-setting-artemis-ii-moonfarers-back-to-earth/',
    events:[
      ['start',0,'High Earth orbit','Following upper stage separation the crew tested how Integrity handled under manual control. The initial loop kept Orion near Earth for systems checks.'],
      ['burn',1310,'Translunar injection','The European Service Module’s engine fired near Earth to put the crew on a free-return path. Lunar gravity would bend the flight path back toward Earth.'],
      ['course',5824,'Course correction','An 18-second maneuver refined the approach to the Moon after the first two planned corrections were canceled.'],
      ['flyby',7022,'Lunar flyby','Orion swept behind the Moon. The crew photographed the far side and saw Earth set beyond the lunar horizon. Open the flyby view for the closest pass.',true],
      ['range',7027,'Crew distance record','The crew traveled farther from Earth than any previous astronauts. NASA reported 252,756 miles from the surface. The range readout here measures from Earth’s center.'],
      ['home',11574,'Return correction','A small velocity change refined Orion’s path toward the entry corridor in Earth’s atmosphere.'],
      ['end',12830,'Approaching Earth','After service module separation, the crew module approached the atmosphere. The track stops here. The crew splashed down in the Pacific at 00:07 UTC on April 11.']
    ]
  },
  I:{
    launch:'2022-11-16T06:47:44Z',return:'2022-12-11T17:40Z',ship:'Orion',crew:'Uncrewed',id:-1023,
    link:'https://www.nasa.gov/reference/artemis-i-mission-timeline/',
    events:[
      ['start',0,'Outbound coast','Orion had separated from the upper stage of the first Space Launch System. This uncrewed flight tested navigation, power and thermal protection.'],
      ['flyby',7452,'Outbound flyby','Orion fired its main engine and passed close to the Moon to set up a wide, stable orbit. Open the flyby view to follow the turn.',true],
      ['orbit',13750,'Distant retrograde orbit','On November 25, Orion entered a distant lunar orbit. It traveled around the Moon in the opposite direction to the Moon’s orbit around Earth.'],
      ['range',18020,'Farthest from Earth','Orion reached about 438,600 km from Earth’s center. The spacecraft was then on the far side of its wide lunar arc.'],
      ['depart',22390,'Leaving lunar orbit','A departure maneuver on December 1 set up Orion’s second close encounter with the Moon.'],
      ['return',27838,'Return flyby','The spacecraft skimmed the Moon again. A powered flyby directed it back toward Earth for a high-speed test of the heat shield.',true],
      ['end',36510,'Approaching Earth','The track ends before the skip entry. Orion briefly climbed back up through the atmosphere before its final descent and Pacific splashdown at 17:40 UTC.']
    ]
  }
};
export const minus=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit=a=>a.map(v=>v/Math.hypot(...a));
const project=(p,[x,y])=>[dot(p,x),dot(p,y)];
const relative=r=>minus(r.slice(1,4),r.slice(4));

export function sample(rows,minute){
  let low=0,high=rows.length-1;
  while(high-low>1){
    const mid=(low+high)>>1;
    if(rows[mid][0]<=minute)low=mid;else high=mid;
  }
  const a=rows[low],b=rows[high];
  const f=Math.max(0,Math.min(1,(minute-a[0])/(b[0]-a[0])));
  return a.map((x,i)=>x+(b[i]-x)*f);
}
export function readings(row){
  const earth=Math.hypot(...row.slice(1,4)),moon=Math.hypot(...relative(row));
  return {earth,moon,altitude:moon-1737.4,delay:earth/299792.458};
}
export function axes(rows,minute){
  // Put the radius and transverse velocity at closest approach in the camera plane.
  const y=unit(relative(sample(rows,minute)));
  const motion=minus(relative(sample(rows,minute+2)),relative(sample(rows,minute-2)));
  const x=unit(minus(motion,y.map(v=>v*dot(motion,y))));
  return [x,y];
}
export function position(row,plane){
  if(plane)return project(relative(row),plane);
  // The Earth–Moon line rotates with the Moon. North is the ecliptic pole.
  const [x,y,z]=row.slice(4);
  return project(row.slice(1,4),[unit([x,y,z]),unit([-y,x,0])]);
}
export function state(mission,params){
  const events=mission.events;
  const fly=events.find(e=>e[4]&&e[0]===params.get('view'));
  const event=events.find(e=>e[0]===params.get('event'))||fly||events.find(e=>e[4]);
  const start=fly?fly[1]-120:0,end=fly?fly[1]+120:events.at(-1)[1];
  const minute=Number(params.get('at')||NaN);
  return {fly,start,end,minute:minute>=start&&minute<=end?minute:fly?.[1]??event[1]};
}
