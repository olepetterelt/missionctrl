import {$,el,button,stats} from '../labs/common.js';

import {parents,day,selection,system} from './model.js';
import {notes} from './highlights.js';
import {paintSky} from './drawing.js';

const params=new URLSearchParams(location.search);
const view=selection(params);
const map=$('map'),time=$('time'),other=$('other'),play=$('play');
const entries=parents.flatMap(system);
const number=(n,digits=0)=>n.toLocaleString('en-US',{maximumFractionDigits:digits});
const diameter=m=>number(m.radius*2,2)+' km';
const duration=m=>m.period<day?number(m.period/3600,2)+' hours':number(m.period/day,2)+' days';
const gravity=m=>number(m.gravity,4)+' m/s²';
let moons,current,sky,seconds=view.days*day,horizon,frame,previous,lastPaint=0,drag;
const initialCompare=params.get('with');
let compare=entries.find(m=>m.name===initialCompare)||entries[0];

function message(t){$('share').textContent=t;setTimeout(()=>$('share').textContent='Copy view link',2200);}
$('share').onclick=async()=>{
  const url=new URL(location.href);
  url.search=new URLSearchParams({moon:current.name,with:compare.name,angle:view.angle,tilt:view.tilt,
    days:(seconds/day).toFixed(6),size:view.physical?'true':'markers',fit:view.focus?'moon':'all'});
  try{await navigator.clipboard.writeText(url.href);message('Link copied');}
  catch{window.prompt('Copy this view link',url.href);}
};
function comparison(){
  if(current===compare)compare=entries.find(m=>m.name===(current.name==='Moon'?'Europa':'Moon'));
  for(const option of other.options)option.disabled=option.value===current.name;
  other.value=compare.name;
  $('a').textContent=current.name;$('b').textContent=compare.name;
  $('properties').replaceChildren(...[
    ['Diameter',diameter],['Surface gravity',gravity],['Period',duration],
    ['Orbits',m=>m.parent],['Mean radius',m=>number(m.radius,2)+' km']
  ].map(([label,format])=>{
    const row=el('tr');row.append(el('td',label),el('td',format(current)),el('td',format(compare)));return row;
  }));
  $('spheres').replaceChildren(...[current,compare].map(m=>{
    const fig=el('figure'),slot=el('div',null,'slot'),body=el('div',null,'body');
    body.style.width=m.radius/Math.max(current.radius,compare.radius)*100+'%';
    body.style.setProperty('--tone',m.color);slot.append(body);
    fig.append(slot,el('figcaption',m.name));return fig;
  }));
  const [big,small]=[current,compare].sort((a,b)=>b.radius-a.radius);
  $('ratio').textContent=big.name+' has '+number(big.radius/small.radius,3)+'× the diameter of '+small.name+
    '. Both disks use the same scale. Smaller moons can be less than a pixel across.';
}
for(const moon of entries)other.add(new Option(moon.name+' · '+moon.parent,moon.name));
other.onchange=()=>{compare=entries.find(m=>m.name===other.value);comparison();};

function refresh(){
  if(!current)return;
  sky=paintSky(map,moons,current,view,refresh);
  sky.draw(seconds);
}
function update(){
  sky.draw(seconds);
  time.value=seconds/horizon*10000;
  const text=number(seconds/3600,2)+' h elapsed';
  time.setAttribute('aria-valuetext',text);
  $('elapsed').textContent=text;
  const p=current.at(seconds);
  $('distance').textContent=number(p.distance)+' km';
  $('speed').textContent=number(p.speed,3)+' km/s';
  $('delay').textContent=number(p.delay,3)+' s';
  $('period').disabled=seconds+current.period>horizon+.001;
}
function pause(){
  cancelAnimationFrame(frame);frame=previous=0;play.textContent='Play';
}
function tick(t){
  if(!previous)previous=t;
  if(t-lastPaint>=33){
    seconds=Math.min(horizon,seconds+Math.max(0,t-previous)*Number($('rate').value)/1000);
    previous=t;lastPaint=t;update();
  }
  if(seconds>=horizon)pause();else frame=requestAnimationFrame(tick);
}
play.onclick=()=>{
  if(frame)return pause();
  if(seconds>=horizon)seconds=0;
  play.textContent='Pause';frame=requestAnimationFrame(tick);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
function seek(t){pause();seconds=Math.min(t,horizon);update();}
$('reset').onclick=()=>seek(0);
$('period').onclick=()=>seek(seconds+current.period);
time.oninput=()=>seek(horizon*Number(time.value)/10000);
function angleControls(){
  $('tilt').value=view.tilt;$('angle').value=view.angle;
  $('tilt').setAttribute('aria-valuetext',view.tilt+' degrees');
  $('angle').setAttribute('aria-valuetext',view.angle+' degrees');
  refresh();
}
for(const key of ['tilt','angle'])$(key).oninput=()=>{view[key]=Number($(key).value);angleControls();};
$('above').onclick=()=>{view.tilt=90;angleControls();};
$('edge').onclick=()=>{view.tilt=0;angleControls();};
function scales(){
  $('fit').value=view.focus?'moon':'all';
  $('physical').setAttribute('aria-pressed',String(view.physical));
  $('scale').textContent=view.physical?'Mean radii to scale':'Moon markers enlarged';
  refresh();
}
$('physical').onclick=()=>{view.physical=!view.physical;scales();};
$('fit').onchange=()=>{view.focus=$('fit').value==='moon';scales();};
function select(m){
  current=m;view.moon=m.name;
  for(const b of $('choices').children)b.setAttribute('aria-pressed',String(b.textContent===m.name));
  $('name').textContent=m.name;
  $('direction').textContent=m.inclination>90?'Retrograde':'Prograde';
  $('about').textContent=notes[m.name];
  stats($('motion-data'),[['Distance',''],['Orbital speed',''],['One-way signal',''],['Orbit period',duration(m)],
    ['Diameter',diameter(m)],['Gravity',gravity(m)],['Semimajor axis',number(m.a)+' km'],['Inclination',m.inclination+'°']]);
  ['distance','speed','delay'].forEach((key,i)=>$('motion-data').querySelectorAll('dd')[i].id=key);
  map.setAttribute('aria-label',m.parent+' orbital simulation. Selected moon '+m.name+'. '+$('direction').textContent+' motion.');
  const links=$('links');links.replaceChildren();
  function link(title,url){const a=el('a',title+' →');a.href=url;links.append(a);}
  if(m.name==='Moon'){
    link('Artemis','/artemis/');link('Moon atlas','/atlas/?body=moon');link('Moon planner','/moon-planner/');
  }
  if(m.name==='Europa')link('Europa Clipper signal','/deep-space/?craft=-159#delay-tool');
  if(m.parent==='Mars')link('Mars atlas','/atlas/?body=mars');
  link('Orbit Lab','/orbit-lab/?body='+m.parent+'&low=400&high=400');
  comparison();refresh();update();
}
function load(parent,name){
  pause();view.parent=parent;
  for(const b of $('parents').children)b.setAttribute('aria-pressed',String(b.textContent===parent));
  moons=entries.filter(m=>m.parent===parent);
  horizon=4*Math.max(...moons.map(m=>m.period));
  seconds=Math.min(seconds,horizon);
  $('system').textContent=parent+' · '+moons.length+' shown';
  $('solar').href='/solar-system/?track='+parent;
  $('choices').replaceChildren(...moons.map(m=>{
    const b=button(m.name,()=>select(m));b.style.setProperty('--tone',m.color);return b;
  }));
  select(moons.find(m=>m.name===name)||moons[0]);
  scales();
}
for(const parent of parents)$('parents').append(button(parent,()=>{
  seconds=0;load(parent,selection(new URLSearchParams({planet:parent})).moon);
}));
map.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  map.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:view.angle,tilt:view.tilt};
};
map.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)<5&&!drag.moved)return;
  drag.moved=true;view.angle=(Math.round(drag.angle+dx*.55)%360+360)%360;
  view.tilt=Math.max(0,Math.min(90,Math.round(drag.tilt+dy*.35)));angleControls();
};
map.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  const rect=map.getBoundingClientRect();
  const picked=!drag.moved&&sky.pick(e.clientX-rect.left,e.clientY-rect.top);
  if(picked)select(picked);
  drag=null;
};
map.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null;};
load(view.parent,view.moon);angleControls();
new ResizeObserver(refresh).observe(map);
