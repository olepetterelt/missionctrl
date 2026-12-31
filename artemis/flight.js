import { $, button, el, stats, setQuery } from '../labs/common.js';

const records = 'https://www.nasa.gov/reference/artemis-i-mission-timeline/';
const results = 'https://www.nasa.gov/news-release/nasa-welcomes-record-setting-artemis-ii-moonfarers-back-to-earth/';
const plan = 'https://www.nasa.gov/missions/artemis/nasas-artemis-iii-mission-to-test-future-moon-lander-operations/';
const landing = 'https://www.nasa.gov/event/artemis-iv/';
const campaign = 'https://www.nasa.gov/humans-in-space/artemis/';
const surface = ['hls-eva-apr2020.jpg','NASA concept of astronauts working near a lunar lander'];
const orbit = ['ii-15.jpg','Moon and distant Earth from Artemis II · NASA'];
const profile = ['2-artemis-iii-con-ops-oct2026.jpg','NASA’s planned Artemis III flight sequence'];
const flights = [
  { id:'I', year:'2022', title:'Orion’s first lunar flight', source:records,
    facts:[['Crew','Uncrewed'],['Flight time','25 d 10 h 53 m'],['Launch site','LC-39B'],['Destination','Lunar orbit']],
    steps:[
      ['Liftoff','16 Nov 2022','The first Space Launch System rocket carried Orion off the pad in Florida. This flight tested the rocket, spacecraft and ground teams together.','nhq202211160002orig.jpg','SLS launches at night · NASA'],
      ['Outbound flyby','21 Nov 2022','Orion used the Moon’s gravity and a service module burn to head toward a distant retrograde orbit.','flight-day-6.jpg','Orion passing the Moon on flight day six · NASA'],
      ['Distant retrograde orbit','25 Nov 2022','Orion entered a wide orbit around the Moon, traveling in the opposite direction to the Moon’s motion around Earth.','day-12.jpg','View from Orion during flight day 12 · NASA'],
      ['Recovery','11 Dec 2022','After returning at lunar reentry speed, Orion deployed its parachutes and splashed down in the Pacific. Recovery teams brought the capsule aboard USS Portland.','52559207211-3283df8575-c.jpg','Orion during recovery · NASA']
    ]},
  { id:'II', year:'2026', title:'A crew around the Moon', source:results,
    facts:[['Crew','4'],['Distance flown','695,081 mi'],['Earth distance peak','252,756 mi'],['Flyby altitude','4,067 mi']],
    steps:[
      ['First crewed launch','1 Apr 2026','Four astronauts left Kennedy Space Center aboard Orion Integrity. Their first tasks included checking life support and practicing manual control in Earth orbit.','ii-7.jpg','Artemis II launch · NASA'],
      ['Departure from Earth orbit','2 Apr 2026','A burn of the service module engine put the crew on course for a lunar flyby with a free return toward Earth.','ii-19.jpg','The four astronauts inside Orion during the mission · NASA'],
      ['Lunar flyby','6 Apr 2026','The crew observed the far side, photographed a solar eclipse and traveled farther from Earth than any previous crew. Light took about 1.36 seconds to cross that distance one way.','ii-14.jpg','Earth setting behind the Moon from Orion · NASA'],
      ['Pacific return','11 Apr 2026 · 00:07 UTC','Orion splashed down off San Diego on the evening of April 10 local time. NASA subsequently revised the total flight distance to 695,081 miles.',...orbit]
    ]},
  { id:'III', year:'2027', title:'Two dockings in Earth orbit', source:plan,
    facts:[['Target','2027'],['Planned duration','14 days'],['Crew','4 assigned'],['Launches','3 planned'],['Docking tests','2 planned']],
    steps:[
      ['Ground testing','28 Dec 2026 · Rollout complete','The SLS core stage and boosters reached Pad 39B. NASA targeted January 6, 2027 at the earliest for a fueling rehearsal to check redesigned hydrogen connections. Orion stays off the rocket for this test.','sls-short-stack-roll-out-dec-2026.jpg','Artemis III short stack rollout · NASA','https://www.nasa.gov/missions/artemis/nasas-artemis-iii-short-stack-tanking-test-countdown-explained/'],
      ['Launch and rendezvous','Planned · Three launches','Blue Moon would launch first and wait roughly 440 km above Earth. Orion would follow, raising its orbit to about 555 km before approaching the lander. Starship would launch later.',...profile],
      ['Blue Moon docking','Planned · About two days docked','Orion would approach a port beside the Blue Moon cabin. The crew would open the hatch, enter the test vehicle and evaluate the atmosphere, controls and life support.','blue-origin-blue-moon-mark-2.png','Blue Moon Mark 2 docking concepts · Blue Origin via NASA'],
      ['Starship docking','Planned · Up to two hours','Orion would align with the port on Starship’s nose. The teams would test control, software and communications with the astronauts remaining inside Orion.','spacex-starship.png','Starship docking concepts · SpaceX via NASA'],
      ['Science and return','Planned · Pacific recovery','The crew may have up to five additional days for suit checks and research, including testing health assessments without direct contact with mission control. The plan ends with splashdown off California.',...profile]
    ]},
  { id:'IV', year:'2028', title:'Return to the lunar surface', source:landing,
    facts:[['Target','Early 2028'],['Region','South pole'],['Surface crew','2 planned'],['Lander','Pending']],
    steps:[
      ['Lunar transfer','Planned · Orion','Orion would take the crew to lunar orbit. NASA says lander readiness will determine which provider flies the landing.',...orbit],
      ['Surface operations','Planned · Lunar south pole','Two astronauts would transfer to the lander, descend near the south pole and collect samples for scientists on Earth.',...surface],
      ['Rendezvous and return','Planned · Lunar orbit','After ascent, the surface crew would rejoin Orion in lunar orbit for the trip home and a Pacific splashdown.',...orbit]
    ]},
  { id:'V', year:'2028', title:'Building a lunar presence', source:'https://www.nasa.gov/event/artemis-v/',
    facts:[['Target','Late 2028'],['Landing','Second planned'],['Crew','Pending'],['Duration','Pending']],
    steps:[
      ['Second landing','Campaign objective','NASA is targeting a second surface expedition in 2028 using a standardized Space Launch System configuration. The schedule remains provisional.',...orbit],
      ['Moon base groundwork','Longer-term objective','NASA aims to begin work toward a lunar base and establish roughly annual surface missions. The precise site and surface assignments remain open.',...surface,campaign]
    ]}
];

let flight, step, timer;
function pause() {
  clearInterval(timer);
  timer=null;
  $('tour').textContent='Play tour';
}
function select(i, user=true) {
  if(user) pause();
  step=i;
  const [,headline,text,image,caption,url] = flight.steps[i];
  $('counter').textContent='Step '+(i+1)+' / '+flight.steps.length;
  $('media').href=$('flight-photo').src='/assets/artemis/'+image;
  $('flight-photo').alt=$('caption').textContent=caption;
  $('step-title').textContent=headline;
  $('brief').textContent=text;
  $('ref').href=url||flight.source;
  $('ref').textContent='NASA source ↗';
  $('back').disabled=i===0;
  $('forward').disabled=i===flight.steps.length-1;
  Array.from($('steps').children).forEach((node,j)=>node.setAttribute('aria-pressed',i===j));
  if($('forward').disabled) pause();
  if(user) setQuery({flight:flight.id,step:i+1});
}
function openFlight(f,i=0,user=true) {
  pause();
  flight=f;
  const completed=flights.indexOf(f)<2;
  $('phase').textContent='Artemis '+f.id+'   /   '+(completed?'Flight record':'Mission plan')+'   /   '+f.year;
  $('phase').style.color=completed?'#76e1ad':'#ffca79';
  $('mission').textContent=f.title;
  const id='artemis-'+f.id.toLowerCase();
  $('dossier').href='#'+id;
  const replayId=completed?f.id:'II';
  $('replay').href='/artemis-replay/?flight='+replayId;
  $('replay').textContent='Replay Artemis '+replayId+' →';
  const names=Array.from($(id).querySelectorAll('tbody tr'),row=>row.cells[0].textContent+' ('+row.cells[1].textContent.toLowerCase()+')');
  $('crew').hidden=!names.length;
  $('crew').replaceChildren();
  names.forEach((name,i)=>{
    const link=el('a',name);
    link.href='/astronauts/?item='+encodeURIComponent(name.split(' (')[0]);
    $('crew').append(i?' · ':'',link);
  });
  stats($('mission-data'),f.facts);
  Array.from($('mission-list').children).forEach((b,j)=>b.setAttribute('aria-pressed',flights[j]===f));
  $('steps').replaceChildren(...f.steps.map(([name],j)=>{
    const b=button(name,()=>select(j));
    b.className='stage';
    b.prepend(el('span','0'+(j+1)));
    return b;
  }));
  select(f.steps[i]?i:0,user);
  $('flight-deck').hidden=false;
}
for(const f of flights) {
  const b=button(f.id,()=>openFlight(f));
  b.setAttribute('aria-label','Artemis '+f.id);
  b.prepend(el('span','Artemis ','prefix'));
  b.append(el('small',f.year));
  $('mission-list').append(b);
}
$('back').onclick=()=>select(step-1);
$('forward').onclick=()=>select(step+1);
$('tour').onclick=()=>{
  if(timer) return pause();
  if(step===flight.steps.length-1) select(0);
  $('tour').textContent='Pause';
  timer=setInterval(()=>select(step+1,false),11000);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
const params=new URLSearchParams(location.search);
openFlight(flights.find(f=>f.id===params.get('flight'))||flights[2],Number(params.get('step'))-1,false);

async function news(feed) {
  const res=await fetch('/exploration-feed?feed='+feed,{signal:AbortSignal.timeout(9000)});
  if(!res.ok)throw Error();
  const doc=new DOMParser().parseFromString(await res.text(),'application/xml');
  return Array.from(doc.querySelectorAll('item'),item=>({
    title:item.querySelector('title')?.textContent.trim(),
    href:item.querySelector('link')?.textContent.trim(),
    date:Date.parse(item.querySelector('pubDate')?.textContent)
  })).filter(r=>r.title && /^https:\/\/www\.nasa\.gov\//.test(r.href) && Number.isFinite(r.date));
}
const feeds=await Promise.allSettled(['artemis','lunar'].map(news));
const posts=feeds.flatMap(f=>f.value||[]).sort((a,b)=>b.date-a.date);
if(posts.length) {
  $('reports').replaceChildren(...[...new Map(posts.map(p=>[p.href,p])).values()].slice(0,4).map(post=>{
    const a=el('a',post.title);
    a.href=post.href;
    a.prepend(el('time',new Date(post.date).toISOString().slice(0,10),'code'));
    return a;
  }));
  $('report-source').textContent='NASA · '+feeds.filter(f=>f.value?.length).length+' of 2 feeds available · publication dates in UTC';
} else $('report-source').textContent='NASA feeds unavailable · showing selected December 2026 reports';
