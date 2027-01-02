import {$,el,button,stats,setQuery,utc} from '../labs/common.js';
import {contacts} from '../mission-events.js';
import {duration,bitrate} from '../deep-space/metrics.js';
import {au,day,end,fleet,position,measure} from './math.js';
import {render} from './map.js';

const params=new URLSearchParams(location.search),map=$('map'),scrub=$('scrub');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const view={yaw:0,pitch:0,origin:'Earth',scale:'log'};
let selected=fleet.find(([id])=>id===Number(params.get('craft')))||fleet[0];
let paused=reduced.matches,playing=false,now=true,time=Date.now(),tables,first,last,rows,home,hits=[];
let network,busy=false,lastPaint=0,lastStep=0,pointer;
const buttons=new Map();
function choose(entry){
  selected=entry;
  setQuery({craft:selected[0]});
  stationInfo();
  update();
}
for(const entry of fleet){
  const [id,name]=entry;
  const row=button('',()=>choose(entry)),label=el('strong',name);
  label.prepend(el('i'));
  row.append(label,el('span','—'));
  row.disabled=true;
  $('roster').append(row);
  buttons.set(id,row);
}
function draw(){
  if(home)hits=render(map,view,home,rows,selected[0],paused||reduced.matches?null:performance.now()%4200/4200);
}
function update(){
  if(!tables)return;
  time=Math.max(first,Math.min(last,now&&!paused?Date.now():time));
  home=position(tables[399],time);
  rows=fleet.map(([id,name])=>{
    const row=buttons.get(id);
    const data=measure(tables[id],tables[399],time);
    row.disabled=false;
    row.setAttribute('aria-pressed',String(id===selected[0]));
    row.lastElementChild.textContent=duration(data.delay);
    return {id,name,...data};
  });
  const row=rows.find(r=>r.id===selected[0]);
  $('craft-title').textContent=row.name;
  $('mission').textContent=selected[3];
  $('map-name').textContent=row.name+' / '+(now&&time<last&&time>first?'Now':'Model');
  $('epoch').textContent=new Date(time).toISOString().slice(0,19).replace('T',' ')+' UTC';
  $('legend').textContent=view.origin+' center · '+$('scale').selectedOptions[0].text+' · Tilt '+Math.round(view.pitch*180/Math.PI)+'°';
  stats($('readings'),[
    ['From Earth',Math.round(row.range).toLocaleString('en-US')+' km'],
    ['From Sun',(row.solar/au).toFixed(4)+' AU'],
    ['Range rate',(row.rate>0?'+':'')+row.rate.toFixed(2)+' km/s'],
    ['One way',duration(row.delay)],['Round trip',duration(2*row.delay)]
  ]);
  scrub.value=String(time);
  scrub.setAttribute('aria-valuetext',utc(time));
  $('now').disabled=Date.now()>last||Date.now()<first;
  $('play').textContent=playing&&!paused?'Stop playback':'Play 1 day/s';
  $('pause').textContent=paused?'Resume':'Pause';
  $('pause').setAttribute('aria-pressed',String(paused));
  draw();
}
function install(data,label){
  tables=data;
  first=Math.max(...Object.values(data).map(t=>t.start));
  last=Math.min(...Object.values(data).map(end));
  scrub.min=String(first);scrub.max=String(last);
  const report=label+' · '+utc(first)+' – '+utc(last);
  $('source').textContent=report+((Date.now()<first||Date.now()>last)?' · Archive only. Current time outside the modeled interval.':'');
  update();
}
async function load(){
  try{
    const backup=await (await fetch('/radar/snapshot.json')).json();
    install(backup,'JPL Horizons · Saved 2 Jan 2027 · Checking updated trajectories');
  }catch{}
  try{
    // Respect JPL's one-request-at-a-time guidance. Only swap a complete set.
    const fresh={};
    for(const id of [399,...fleet.map(r=>r[0])]){
      const response=await fetch('/radar-data?id='+id,{signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(data.id!==id||data.xyz.length!==281||!Number.isFinite(data.start))throw Error();
      fresh[id]=data;
    }
    install(fresh,'JPL Horizons · Weekly trajectory set');
  }catch{
    if(tables)install(tables,'Updated set unavailable · JPL Horizons saved 2 Jan 2027');
    else $('source').textContent='Trajectories unavailable. Reload to retry. The NASA station report is independent.';
  }
}
function stationInfo(){
  const recent=network&&Date.now()-network.time<180000;
  const matches=entry=>recent?network.links.filter(link=>link.name===entry[2]):[];
  for(const entry of fleet)buttons.get(entry[0]).querySelector('i').classList.toggle('contact',matches(entry).length>0);
  const links=matches(selected);
  const node=$('links');
  node.replaceChildren();
  $('link-status').textContent=!network?'Station report unavailable.':!recent?'Last report · '+utc(network.time)+' · Expired':
    selected[1]+' · '+(links.length?'Reported link':'No link reported')+' · '+utc(network.time);
  for(const link of links){
    const a=el('a',link.site+' '+link.dish+' '+(link.tx?'↑':'')+(link.rx?'↓':'')+(link.rate?' '+bitrate(link.rate):''));
    a.href='/deep-space/?'+new URLSearchParams({site:link.site,contact:link.key});
    node.append(a);
  }
}
async function receive(){
  if(document.hidden||busy)return;
  busy=true;
  try{
    const res=await fetch('/dsn',{signal:AbortSignal.timeout(12500)});
    if(!res.ok)throw Error();
    const next=contacts(new DOMParser().parseFromString(await res.text(),'application/xml'));
    if(next&&next.time<=Date.now()+120000&&(!network||next.time>network.time))network=next;
  }catch{}finally{busy=false;stationInfo();}
}

function tick(t){
  if(document.hidden)return;
  if(!paused&&tables){
    const advancing=playing;
    if(playing){
      time=Math.min(last,time+(t-lastStep)*day/1000);
      if(time===last)playing=false;
    }
    if(advancing||t-lastPaint>=1000){update();lastPaint=t;}
    else if(!reduced.matches)draw();
  }
  lastStep=t;
}
setInterval(()=>tick(performance.now()),50);
setInterval(receive,45000);
setInterval(stationInfo,15000);
document.addEventListener('visibilitychange',()=>{
  lastStep=performance.now();
  if(!document.hidden){receive();update();}
});
$('pause').onclick=()=>{
  paused=!paused;lastStep=performance.now();update();
};
reduced.onchange=()=>{if(reduced.matches){paused=true;update();}};
$('now').onclick=()=>{now=true;time=Date.now();playing=false;paused=reduced.matches;update();};
$('play').onclick=()=>{
  if(!tables)return;
  playing=paused||!playing;now=false;paused=false;
  if(time>=last&&playing)time=first;
  lastStep=performance.now();
  update();
};
scrub.oninput=()=>{playing=now=false;time=+scrub.value;update();};
for(const key of ['origin','scale'])$(key).onchange=()=>{view[key]=$(key).value;update();};
$('reset').onclick=()=>{view.yaw=view.pitch=0;update();};
function rotate(x,y){
  view.yaw+=x;view.pitch=Math.max(-1.52,Math.min(1.52,view.pitch+y));update();
}
map.onpointerdown=e=>{
  map.setPointerCapture(e.pointerId);
  pointer={x:e.clientX,y:e.clientY,drag:false};
};
map.onpointermove=e=>{
  if(!pointer||!map.hasPointerCapture(e.pointerId))return;
  const x=e.clientX-pointer.x,y=e.clientY-pointer.y;
  if(!pointer.drag&&Math.hypot(x,y)<4)return;
  pointer={x:e.clientX,y:e.clientY,drag:true};
  rotate(x/130,y/130);
};
map.onpointerup=e=>{
  if(!pointer?.drag){
    const x=e.offsetX,y=e.offsetY;
    const hit=hits.find(h=>h.width?x>=h.left&&x<=h.left+h.width&&y>=h.top&&y<=h.top+20:Math.hypot(x-h.x,y-h.y)<10);
    if(hit)choose(fleet.find(row=>row[0]===hit.id));
  }
  pointer=null;
};
map.onkeydown=e=>{
  const moves={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowDown:[0,-.1],ArrowUp:[0,.1]};
  if(Object.hasOwn(moves,e.key)){e.preventDefault();rotate(...moves[e.key]);}
};
const root=$('radar');
function expandLabel(){
  $('expand').textContent=document.fullscreenElement||root.classList.contains('expanded')?'Exit full screen':'Full screen';
}
$('expand').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(root.classList.contains('expanded'))root.classList.remove('expanded');
  else try{await root.requestFullscreen();}catch{root.classList.add('expanded');}
  expandLabel();
};
document.addEventListener('fullscreenchange',expandLabel);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){root.classList.remove('expanded');expandLabel();}});
new ResizeObserver(draw).observe(map);
load();receive();
