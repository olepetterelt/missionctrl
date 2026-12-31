import {$,button,el,setQuery,utc} from '../labs/common.js';
import {missions,readings,sample,state} from './track.js';
import {plot} from './plot.js';

const params=new URLSearchParams(location.search);
let flight,mission,origin,rows,view,paint,chapter,request,previous,frame;
let miles=params.get('units')==='mi';
const stamp=minute=>utc(origin+Math.floor(minute)*60000);
const short=minute=>stamp(minute).slice(5,16);
const distance=km=>Math.round(miles?km/1.609344:km).toLocaleString('en-US')+(miles?' mi':' km');
const put=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text;};
function updateLink(){
  setQuery({flight,view:view.fly?.[0],at:Math.round(view.minute),event:null,units:miles?'mi':null});
  $('link').hidden=true;
  put('copy','Copy replay link');
}
function draw(){
  const m=view.minute;
  const row=sample(rows,m),data=readings(row);
  paint?.(row);
  const elapsed=Math.floor((origin-Date.parse(mission.launch))/60000+m);
  const pad=n=>String(n).padStart(2,'0');
  put('date',stamp(m));
  put('met','T+ '+Math.floor(elapsed/1440)+'d '+pad(Math.floor(elapsed/60)%24)+'h '+pad(elapsed%60)+'m');
  put('earth',distance(data.earth));
  put('alt',distance(data.altitude));
  put('delay',data.delay.toFixed(3)+' s');
  put('units',miles?'Use km':'Use miles');
  put('tick','Peak '+distance(view.peak));
  $('seek').value=Math.round(m);
  $('seek').setAttribute('aria-valuetext',stamp(m));
  const event=mission.events.findLast(e=>e[1]<=m);
  if(chapter!==event){
    chapter=event;
    const [id,minute,label,description]=event;
    put('chapter',stamp(minute));put('headline',label);put('description',description);
    $('coverage').href='/news/?topic=Artemis&date='+stamp(minute).slice(0,10);
    for(const node of $('events').children)node.setAttribute('aria-pressed',node.dataset.event===id);
  }
}
function resize(){
  if($('deck').hidden||!$('route').clientWidth)return;
  paint=plot($('route'),$('chart'),rows,view,resize);
  draw();
}
function pause(){
  cancelAnimationFrame(frame);
  frame=previous=null;
  if(!view)return;
  put('play',view.minute>=view.end?'Replay':'Play');
  updateLink();
}
function seek(m){
  view.minute=Math.max(view.start,Math.min(view.end,m));
  pause();draw();
}
function select(fly,minute){
  const old=view?.fly;
  view=state(mission,new URLSearchParams({view:fly?.[0]||'',at:minute}));
  if(!paint||old!==fly)$('rate').value=fly?'5':'360';
  $('seek').min=view.start;$('seek').max=view.end;
  put('first',short(view.start)+' UTC');put('last',short(view.end)+' UTC');
  put('metric',fly?'Moon altitude':'Earth range');
  put('explain',fly?
    'Four hours around closest approach. The view follows the Moon in the plane of the flyby. The lunar radius is drawn to scale.':
    'Rotating view with Earth on the left and the Moon on the right. Body markers are enlarged. The projection flattens motion out of the plane. Select a flyby to see the clearance.');
  const key=fly?'altitude':'earth';
  view.peak=Math.max(...rows.filter(r=>r[0]>=view.start&&r[0]<=view.end).map(r=>readings(r)[key]),
    readings(sample(rows,view.start))[key],readings(sample(rows,view.end))[key]);
  for(const node of $('views').children)node.setAttribute('aria-pressed',node.dataset.view===(fly?.[0]||''));
  pause();resize();
}
function build(){
  chapter=paint=view=null;
  $('deck').hidden=false;$('notice').hidden=true;
  for(const id of Object.keys(missions))$(id.toLowerCase()).setAttribute('aria-pressed',id===flight);
  put('ship',mission.ship+' · '+mission.crew);
  $('source').href=mission.link;
  $('mission').href='/artemis/?flight='+flight;
  $('jpl').href='https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='+mission.id+'&MAKE_EPHEM=NO';
  $('bounds').replaceChildren(...[['Launch',mission.launch],['Splashdown',mission.return]].map(([label,time])=>
    el('span',label+' · '+utc(Date.parse(time)),'code')));
  $('views').replaceChildren(...[undefined,...mission.events.filter(e=>e[4])].map(fly=>{
    const b=button(fly?.[2]||'Full route',()=>select(fly,fly?fly[1]:view.minute));
    b.dataset.view=fly?.[0]||'';
    return b;
  }));
  $('events').replaceChildren(...mission.events.map(event=>{
    const [id,minute,label]=event;
    const b=button(label,()=>{
      const keep=view.fly&&minute>=view.start&&minute<=view.end;
      select(keep?view.fly:undefined,minute);
      if(matchMedia('(max-width:940px)').matches)$('deck').scrollIntoView({block:'start'});
    });
    b.dataset.event=id;b.append(el('span',short(minute)));
    return b;
  }));
}
async function load(id,options=new URLSearchParams()){
  pause();
  request?.abort();
  const controller=request=new AbortController();
  $('notice').hidden=false;put('notice','Loading Artemis '+id+'…');
  $('deck').hidden=true;
  const timeout=setTimeout(()=>controller.abort(),15000);
  try{
    const response=await fetch('/artemis-replay/'+id.toLowerCase()+'.json',{signal:controller.signal});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(request!==controller)return;
    if(!Number.isFinite(Date.parse(data.start))||data.rows?.at(-1)?.[0]!==missions[id].events.at(-1)[1])throw Error();
    flight=id;mission=missions[id];rows=data.rows;origin=Date.parse(data.start);
  }catch{
    if(request===controller){
      put('notice','Flight archive unavailable. Select either flight to retry.');
      $('bounds').replaceChildren();
      for(const key of ['i','ii'])$(key).setAttribute('aria-pressed',false);
    }
    return;
  }finally{clearTimeout(timeout);}
  build();
  const initial=state(mission,options);
  select(initial.fly,initial.minute);
}
function animate(now){
  if(previous!=null)view.minute=Math.min(view.end,view.minute+(now-previous)/1000*Number($('rate').value));
  previous=now;
  draw();
  if(view.minute>=view.end)pause();
  else frame=requestAnimationFrame(animate);
}
$('play').onclick=()=>{
  if(frame!=null)return pause();
  if(view.minute>=view.end)view.minute=view.start;
  put('play','Pause');
  frame=requestAnimationFrame(animate);
};
$('seek').oninput=e=>seek(+e.target.value);
$('reset').onclick=()=>seek(view.start);
$('units').onclick=()=>{miles=!miles;draw();updateLink();};
$('copy').onclick=async()=>{
  pause();
  try{await navigator.clipboard.writeText(location.href);put('copy','Link copied');}
  catch{$('link').hidden=false;$('link').value=location.href;$('link').select();}
};
function pick(e){
  const r=$('chart').getBoundingClientRect();
  seek(Math.round(view.start+(e.clientX-r.left)/r.width*(view.end-view.start)));
}
$('chart').onpointerdown=e=>{$('chart').setPointerCapture(e.pointerId);pick(e);};
$('chart').onpointermove=e=>{if($('chart').hasPointerCapture(e.pointerId))pick(e);};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&frame!=null)pause();});
new ResizeObserver(resize).observe($('route'));
for(const key of ['i','ii'])$(key).onclick=()=>load(key.toUpperCase());
load(params.get('flight')==='I'?'I':'II',params);
