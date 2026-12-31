import { $,button,el } from './common.js';
import {monitors,defaults,chosen,arrival,flybys,nextSaved,nextPlan} from './watch.js';
import {delayAt,duration} from '../deep-space/metrics.js';
import {currentScales,recent,stamp} from '../space-weather/data.js';
import {au,ld} from '../near-earth-objects/distances.js';

const key='missionctrl.watch.v1',journalKey='missionctrl.journal.v1',launchKey='missionctrl.launches.v1';
const signals={voyager:-31,webb:-170,mars:499};
const strip=$('watch-strip'),dialog=$('watch-dialog');
const stopped=()=>document.hidden||document.body.classList.contains('paused')||document.body.classList.contains('wallboard');
const cards=new Map(),data=new Map(),polling=new Set(),checked=new Map(),watching=new Set();
function local(id,fallback){
  try{
    const value=JSON.parse(localStorage.getItem(id));
    if(Array.isArray(value))return value;
  }catch{}
  return fallback;
}
let selection=chosen(local(key,defaults));
let plans,saved;
function personal(){
  plans=selection.includes('journal')?local(journalKey,[]):[];
  saved=selection.includes('launches')?local(launchKey,[]):[];
}
function show(id,value,detail,href=monitors[id][1],warning=false){
  const c=cards.get(id);
  if(!c)return;
  if(c.value.textContent!==value)c.value.textContent=value;
  if(c.detail.textContent!==detail)c.detail.textContent=detail;
  c.detail.classList.toggle('warning',warning);
  c.link.title=[monitors[id][0],value,detail].join(' · ');
  if(c.link.getAttribute('href')!==href)c.link.href=href;
}
function update(now=Date.now()){
  if(stopped())return;
  for(const id of selection){
    const payload=data.get(id);
    if(id==='journal'){
      const entry=nextPlan(plans,now);
      if(entry)show(id,entry.target,stamp(entry.time)+' · '+arrival(entry.time-now));
      else show(id,'No upcoming plans','Open the observation journal');
      continue;
    }
    if(id==='launches'&&!saved.length){show(id,'No saved launches','Open the launch schedule');continue;}
    if(payload===undefined)continue;
    if(id==='artemis'){
      if(payload)show(id,payload.title,'NASA · '+stamp(payload.time).slice(0,10)+' · Mission updates','/artemis/?flight=III#reports');
      else show(id,'Earth orbit docking tests','2027 target · NASA news unavailable');
      continue;
    }
    if(!payload){show(id,'Unavailable','Open details · Retry pending',undefined,true);continue;}
    if(id in signals){
      const delay=delayAt(payload,now);
      if(!delay){show(id,'Updating…','JPL light time outside valid hour');continue;}
      const distance=Math.round(delay*299792.458/100)*100;
      show(id,'≈ '+duration(delay),'One-way · '+distance.toLocaleString('en-US')+' km · JPL');
    }else if(id==='hazards'){
      const row=payload[0],old=!recent(row.time,now,30*60000);
      const max=Math.max(...['G','R','S'].map(k=>row[k]??0));
      const label=old?'Last known':max>0?'Activity reported':['G','R','S'].every(k=>row[k]===0)?'No storms':'Partial report';
      show(id,['G','R','S'].map(k=>k+(row[k]??'–')).join('  '),label+' · '+stamp(row.time).slice(old?0:11),undefined,old||max>0);
    }else{
      const rows=Array.isArray(payload.data)?payload.data:[];
      const prefix=payload.stale?'Cached · ':'';
      if(id==='flyby'){
        const next=flybys(rows,now)[0];
        if(next)show(id,next.name+' · '+(next.distance*ld).toFixed(2)+' LD',prefix+'In ≈ '+arrival(next.when-now)+' · JPL','/near-earth-objects/?object='+encodeURIComponent(next.name));
        else show(id,'No upcoming passes',prefix+'JPL · Seven-day sample');
      }
      if(id==='crew')show(id,rows.length?rows.length+' reported':'No roster',prefix+'Launch Library · '+stamp(payload.updatedAt));
      if(id==='launches'){
        const row=nextSaved(saved,rows,now);
        if(row)show(id,row.name,prefix+spaceData.eventDate(row.net,row.net_precision?.name)+' · '+(row.status?.abbrev||'TBD'),'/launches/?launch='+encodeURIComponent(row.id));
        else show(id,saved.length+' saved','Outside current schedule · Review');
      }
    }
  }
}
async function fetchData(id){
  if(id==='hazards')return currentScales();
  if(id==='artemis'){
    const reports=await Promise.allSettled(['lunar','artemis'].map(async feed=>{
      const response=await fetch('/exploration-feed?feed='+feed,{signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw Error();
      const xml=new DOMParser().parseFromString(await response.text(),'application/xml');
      return [...xml.querySelectorAll('item')].map(post=>({
        title:post.querySelector('title')?.textContent?.trim(),
        time:Date.parse(post.querySelector('pubDate')?.textContent)
      }));
    }));
    return reports.flatMap(r=>r.value||[]).filter(r=>/Artemis III\b/i.test(r.title)&&Number.isFinite(r.time)&&r.time<=Date.now())
      .sort((a,b)=>b.time-a.time)[0]||null;
  }
  const result=await fetch('/dsn?id='+signals[id],{signal:AbortSignal.timeout(11000)});
  if(!result.ok)throw Error();
  const record=await result.json();
  return delayAt(record,Date.now())?record:null;
}
function refresh(){
  if(stopped())return;
  const now=Date.now();
  for(const id of selection){
    if(id==='journal')continue;
    if(['flyby','crew','launches'].includes(id)){
      if(!watching.has(id)){
        watching.add(id);
        spaceData.watch(id==='flyby'?'approaches':id,id==='launches'?15:30,value=>{data.set(id,value);update();});
      }
      continue;
    }
    if(polling.has(id))continue;
    const cached=data.get(id);
    if(id in signals&&cached&&delayAt(cached,now))continue;
    const period=!cached?60000:id==='artemis'?1800000:300000;
    if(now-(checked.get(id)||0)<period&&!(id in signals&&cached))continue;
    polling.add(id);
    fetchData(id).catch(()=>null).then(result=>{
      polling.delete(id);checked.set(id,Date.now());
      data.set(id,result);update();
    });
  }
  update();
}
function draw(){
  personal();
  cards.clear();
  strip.replaceChildren(...selection.map((id,i)=>{
    const [name,href]=monitors[id];
    const link=el('a'),value=el('strong','Acquiring…'),detail=el('small','Open details');
    link.href=href;link.dataset.key=id;
    link.style.setProperty('--tint',['#9acbff','#63dfc3','#ffc57a','#bca8ff'][i]);
    link.append(el('b',name),value,detail);cards.set(id,{link,value,detail});
    return link;
  }));
  refresh();
}
const slots=Array.from({length:4},(_,i)=>{
  const label=el('label',String(i+1).padStart(2,'0')),select=el('select');
  select.add(new Option('None',''));
  for(const [id,[name]] of Object.entries(monitors))select.add(new Option(name,id));
  label.append(select);$('watch-warning').before(label);
  return select;
});
function fill(keys){slots.forEach((slot,i)=>slot.value=keys[i]||'');$('watch-warning').textContent='';}
$('monitors').onclick=()=>{fill(selection);dialog.showModal();};
$('cancel-watch').onclick=()=>dialog.close();
$('reset-watch').onclick=()=>fill(defaults);
dialog.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  const ids=slots.map(slot=>slot.value).filter(Boolean);
  if(new Set(ids).size!==ids.length){$('watch-warning').textContent='Choose each monitor once.';return;}
  selection=ids;
  try{localStorage.setItem(key,JSON.stringify(ids));$('monitor-note').textContent='';}
  catch{$('monitor-note').textContent='Storage unavailable. This layout lasts until reload.';}
  dialog.close();draw();
};
window.addEventListener('storage',e=>{
  if(e.key===key||e.key===null){selection=chosen(local(key,defaults));draw();}
  if(e.key===journalKey||e.key===launchKey){personal();update();}
});
draw();
setInterval(()=>update(),1000);
setInterval(refresh,30000);
for(const evt of ['consolechange','wallchange','visibilitychange'])document.addEventListener(evt,refresh);

// The overview and flyby page use the same time scale and rolling window.
let approaches,rendered;
function listFlybys(){
  if(approaches===undefined||stopped())return;
  const rows=flybys(approaches?.data||[],Date.now()).slice(0,6);
  const tag=[approaches?.updatedAt,approaches?.stale,...rows.map(r=>r.name)].join('/');
  if(tag===rendered)return;
  rendered=tag;
  const status=el('div','','space-data-detail');
  spaceData.status(status,approaches);
  const list=$('asteroid-list');
  list.replaceChildren(status,...rows.map(row=>{
    const item=button('',()=>{
      $('am-name').textContent=row.name;
      $('am-sub').textContent='Predicted approach · ≈ '+stamp(row.when);
      const stats=[['Nominal distance',Math.round(row.distance*au).toLocaleString()+' km'],
        ['Relative speed',Number.isFinite(row.velocity)?row.velocity.toFixed(1)+' km/s':'—'],
        ['Time uncertainty',row.uncertainty||'Unavailable']];
      $('am-stats').replaceChildren(...stats.map(([key,value])=>{
        const cell=el('div','','modal-stat');
        cell.append(el('div',key,'lbl'),el('div',value,'val'));return cell;
      }));
      const link=el('a','View distance range →');
      link.href='/near-earth-objects/?object='+encodeURIComponent(row.name);
      $('am-desc').replaceChildren('Approximate UTC from the JPL orbit solution. ',link);
      $('asteroid-modal').classList.add('open');
    });
    item.className='ast-item';
    item.style.cssText='width:100%;border:0;background:transparent;color:inherit;text-align:left';
    item.append(el('div',row.name,'an'),el('div',stamp(row.when)+' · '+Math.round(row.distance*au).toLocaleString()+' km nominal distance','ad'));
    return item;
  }));
  if(approaches&&!rows.length)list.append(el('div','No upcoming approaches in this feed.','space-data-detail'));
}
spaceData.watch('approaches',30,payload=>{approaches=payload;listFlybys();});
setInterval(listFlybys,60000);
for(const evt of ['consolechange','wallchange','visibilitychange'])document.addEventListener(evt,listFlybys);
