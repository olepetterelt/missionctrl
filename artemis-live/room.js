import {$,el,button} from '../labs/common.js';
import {youtube,schedule,remaining,eventTitle} from './schedule.js';
import {people} from '../astronauts/people.js';
import {news} from '../artemis/news.js';
import './weather.js';

const room=$('room'),full=$('full');
const expanded=()=>document.fullscreenElement===room||room.classList.contains('theater');
function sync(){
  full.setAttribute('aria-pressed',String(expanded()));
  full.querySelector('span').textContent=expanded()?'Exit full screen':'Full screen';
}
async function expand(){
  if(document.fullscreenElement===room)return document.exitFullscreen();
  if(room.classList.contains('theater'))room.classList.remove('theater');
  else {
    try{await room.requestFullscreen();}
    catch{room.classList.add('theater');}
    room.scrollTop=0;
  }
  sync();
}
full.onclick=expand;
document.addEventListener('fullscreenchange',sync);
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||document.querySelector('dialog[open]')||e.target.matches('input,select,textarea'))return;
  if(e.key.toLowerCase()==='f'||(e.key==='Escape'&&room.classList.contains('theater')))expand();
});

let active=null,custom=null,choice=null,selectedCode;
const channels=$('channels');
function poster(){
  $('channel').textContent=choice?.label||'Awaiting webcast';
  $('source').textContent=choice?(choice===custom?'Your link':'Launch Library 2 · Webcast'):'Mission coverage';
  $('play').hidden=$('external').hidden=!choice;
  $('backup').hidden=!!choice;
  if(choice)$('external').href='https://www.youtube.com/watch?v='+choice.code;
}
function play(){
  if(!choice)return;
  active=choice;
  const frame=el('iframe');
  frame.src='https://www.youtube-nocookie.com/embed/'+choice.code+'?autoplay=1&playsinline=1&rel=0';
  frame.title=choice.label;
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen=true;
  $('player').replaceChildren(frame);
  $('poster').hidden=true;
  $('stop').hidden=false;
  $('stop').focus({preventScroll:true});
}
function sources(streams){
  // Keep an open player even when its listing rolls off the feed.
  const options=[...new Map([active,custom,...streams].filter(Boolean).map(s=>[s.code,s])).values()];
  choice=active||options.find(s=>s.code===selectedCode)||options[0];
  channels.hidden=options.length<2;
  channels.replaceChildren(...options.map((s,i)=>new Option((i+1)+' · '+s.label,s.code)));
  channels.value=choice?.code||'';
  channels.onchange=()=>{
    selectedCode=channels.value;
    choice=options.find(s=>s.code===selectedCode);
    poster();
    if(active)play();
  };
  poster();
}
$('play').onclick=play;
$('stop').onclick=()=>{
  active=null;
  $('player').replaceChildren();
  $('poster').hidden=false;
  $('stop').hidden=true;
  sources(info.streams);
};
$('add').onclick=()=>$('input').showModal();
$('cancel').onclick=()=>$('input').close();
$('custom').onsubmit=e=>{
  e.preventDefault();
  const code=youtube($('address').value.trim());
  if(!code){$('invalid').textContent='Enter an HTTPS YouTube watch, live or short video link.';return;}
  $('invalid').textContent='';
  $('input').close();
  e.target.reset();
  selectedCode=code;
  active=choice=custom={code,label:'Custom webcast'};
  sources(info.streams);
  play();
};

const feeds={};
const et=new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',timeStyle:'medium'});
const day=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'2-digit',month:'short'});
const stamp=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
let info,minute=-1;
function update(){
  const now=Date.now();
  info=schedule(feeds,now);
  const {launch,clock,recent,go}=info;
  const row=launch?.row;
  const date=row?spaceData.eventDate(row.net,row.net_precision?.name):'Pending';
  const status=row?.status?.abbrev||'TBD';
  $('status').textContent=(launch?.stale?'Saved · ':'')+'Launch '+status;
  $('kind').textContent=clock?.label||(recent?eventTitle(recent.row):'Launch target');
  $('count').textContent=clock?remaining(clock.time-now):recent?'Check feed':date;
  $('count').classList.toggle('quiet',!clock);
  const details=clock?stamp(clock.time):recent?'Scheduled '+stamp(Date.parse(recent.row.date)):'';
  const target=clock?.launch?'Target only · Check NASA for holds':clock||recent?'Launch target · '+date:
    !row?'Waiting for a launch listing':launch.stale?'Last available schedule':go?'Target time passed · Check NASA':row.status?.name||'Time unconfirmed';
  $('target').textContent=[details,target].filter(Boolean).join('  /  ');
  const feed=(clock&&!clock.launch)||recent?feeds.events:launch;
  $('checked').textContent=feed?'Launch Library 2 · '+stamp(feed.updatedAt??feed.updated):'See NASA Live for updates';
  sources(info.streams);
}
function tick(){
  if(document.hidden)return;
  const now=new Date(),iso=now.toISOString();
  $('utc').textContent=iso.slice(11,19);
  $('eastern').textContent=et.format(now);
  $('today').textContent=day.format(now)+' · UTC';
  if(minute!==now.getUTCMinutes()||info?.clock?.time<=+now){
    minute=now.getUTCMinutes();
    update();
  }
  if(info.clock)$('count').textContent=remaining(info.clock.time-now);
}
tick();
setInterval(tick,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){update();tick();}});
for(const name of ['artemis','events','launches','launchHistory'])spaceData.watch(name,5,value=>{feeds[name]=value;update();});

const figures=[
  ['Flight profile','2-artemis-iii-con-ops-oct2026.jpg','Planned rendezvous, docking tests and return to Earth · NASA'],
  ['Blue Moon','blue-origin-blue-moon-mark-2.png','Blue Moon Mark 2 test vehicle · NASA / Blue Origin'],
  ['Starship','spacex-starship.png','Starship docking concept · NASA / SpaceX']
];
figures.forEach(([name],i)=>$('figure').add(new Option(name,i)));
function show(i){
  const [name,src,text]=figures[i];
  $('figure').value=i;
  $('diagram').src='/assets/artemis/'+src;
  $('diagram').alt=text;
  $('legend').textContent=text+' · Select to enlarge';
  $('figTitle').textContent=name;
}
$('figure').onchange=()=>show(+$('figure').value);
$('enlarge').onclick=()=>{
  $('large').src=$('diagram').src;
  $('large').alt=$('diagram').alt;
  $('lightbox').showModal();
};
$('closeFigure').onclick=()=>$('lightbox').close();
const steps=[
  ['Blue Moon deployment','440 km','Blue Origin sends its test lander into a parking orbit before the crew leaves Earth.',1],
  ['SLS liftoff','LC-39B','The Space Launch System lifts four crew members aboard Orion from Kennedy Space Center. The initial orbit spans roughly 29 to 1,806 km in altitude.',0],
  ['Orbit raising','555 km','Orion raises and circularizes its orbit for the approach to Blue Moon.',0],
  ['Blue Moon docking','~2 days','The crew opens the connecting hatch to evaluate the atmosphere, controls and life support inside Blue Moon.',1],
  ['Starship docking','≤2 h','After Starship launches, Orion leaves Blue Moon and approaches the nose port. The crew stays in Orion throughout this test.',2],
  ['Pacific recovery','~14 days total','Orion separates from its service module before atmospheric entry. The crew returns by parachute off California.',0]
];
const reference=$('reference');
function step(index){
  Array.from($('steps').children,(b,i)=>b.setAttribute('aria-pressed',String(index===i)));
  $('explain').textContent=steps[index][2];
  show(steps[index][3]);
}
steps.forEach(([name,metric],i)=>{
  const b=button('',()=>step(i));
  b.append(el('span','0'+(i+1)),el('strong',name),el('span',metric));
  $('steps').append(b);
});
const sequence=[
  [600,'Terminal count','Ground launch sequencer begins the last ten minutes of the test. Only the core stage and boosters are on the pad.'],
  [360,'Hydrogen replenishment','Stop topping up the liquid hydrogen tank. The launch team can hold here if needed.'],
  [336,'Hydrogen pressure','Authorize liquid hydrogen tank pressurization.'],
  [280,'Bleed check','Authorize the high-flow hydrogen bleed check.'],
  [240,'Auxiliary power','Start the auxiliary power units and stop replenishing liquid oxygen.'],
  [190,'Purge','Ground launch sequencer authorizes purge sequence four.'],
  [170,'Oxygen pressure','Authorize liquid oxygen tank pressurization.'],
  [90,'Internal power','Switch the core stage to internal power.'],
  [33,'Handoff command','The ground system authorizes the automated launch sequencer.'],
  [30,'Flight computer','The core stage flight computer takes over the sequence.'],
  [29,'Test cutoff','Stop the test without ignition or liftoff. Teams can reset to T−10 minutes for additional checks.']
];
const mark=s=>'T−'+remaining(s*1000).slice(3);
let timer;
const scrub=$('scrub');
sequence.forEach(([s,title],i)=>$('milestones').add(new Option(mark(s)+' · '+title,i)));
function hold(){
  clearInterval(timer);
  timer=null;
  $('run').textContent='Start';
}
function practice(){
  const s=600-scrub.value;
  const i=sequence.findLastIndex(([t])=>t>=s);
  $('sim').textContent=mark(s);
  $('milestones').value=i;
  $('explain').textContent=sequence[i][2];
  if(s===29)hold();
}
$('run').onclick=()=>{
  if(timer)return hold();
  if(+scrub.value===571)scrub.value=0;
  const start=performance.now(),offset=+scrub.value;
  $('run').textContent='Hold';
  timer=setInterval(()=>{
    scrub.value=offset+Math.floor((performance.now()-start)/1000*$('speed').value);
    practice();
  },100);
};
$('scrub').oninput=()=>{hold();practice();};
$('speed').onchange=hold;
$('reset').onclick=()=>{scrub.value=0;hold();practice();};
$('milestones').onchange=()=>{scrub.value=600-sequence[$('milestones').value][0];hold();practice();};
function guide(test){
  hold();
  $('plan').setAttribute('aria-pressed',String(!test));
  $('test').setAttribute('aria-pressed',String(test));
  $('practice').hidden=!test;
  $('steps').hidden=test;
  reference.href='https://www.nasa.gov/missions/artemis/'+(test?'nasas-artemis-iii-short-stack-tanking-test-countdown-explained/':'nasas-artemis-iii-mission-to-test-future-moon-lander-operations/');
  if(test)practice();else step(1);
}
$('plan').onclick=()=>guide(false);
$('test').onclick=()=>guide(true);
guide(false);
for(const p of people.filter(p=>p.craft==='Artemis III')){
  const a=el('a',p.name);
  a.href='/astronauts/?item='+encodeURIComponent(p.name);
  a.target='_blank';a.rel='noopener';
  a.append(el('small',p.role+' · '+p.agency));
  $('crew').append(a);
}
$('load').onclick=async()=>{
  $('load').disabled=true;
  try{
    const {open}=await import('./archive.js');
    await open();
    $('load').hidden=true;
  }catch{
    $('load').disabled=false;
    $('load').textContent='Archive unavailable · Retry';
  }
};

async function dispatches(){
  if(document.hidden)return;
  const result=await Promise.allSettled(['artemis','lunar'].map(news));
  const posts=result.flatMap(f=>f.value||[]).sort((a,b)=>b.date-a.date);
  if(posts.length)$('reports').replaceChildren(...[...new Map(posts.map(p=>[p.href,p])).values()].slice(0,4).map(post=>{
    const a=el('a',post.title);
    a.href=post.href;
    a.target='_blank';
    a.rel='noopener';
    a.prepend(el('small',stamp(post.date)));
    return a;
  }));
}
dispatches();
setInterval(dispatches,10*60000);
