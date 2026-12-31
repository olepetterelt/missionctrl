import { $, el, button, utc } from '../labs/common.js';
import { day, windowFor, elevation, validateArchive } from './windows.js';

const key='missionctrl.journal.v1';
const examples={
  oslo:{lat:59.91,lon:10.75,name:'Oslo'},tromso:{lat:69.65,lon:18.96,name:'Tromsø'},
  hawaii:{lat:19.82,lon:-155.47,name:'Maunakea'},chile:{lat:-24.63,lon:-70.4,name:'Paranal'},
  sydney:{lat:-33.87,lon:151.21,name:'Sydney'}
};
const palette={open:'#68d8bb',night:'#152333',moon:'#495c94',dusk:'#ae7c60',day:'#785c35'};
const clock=ms=>new Date(ms).toISOString().slice(11,16);
const date=ms=>new Date(ms).toISOString().slice(0,10);
const label=ms=>new Date(ms).toLocaleDateString('en-GB',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
let entries=[],editing,locked=false;
function feedback(message,warning=false){
  $('feedback').className=warning?'notice':'status';
  $('feedback').textContent=message;
}
function read(){
  return validateArchive(JSON.parse(localStorage.getItem(key)||'[]'));
}
function store(next){
  try{
    // Do not overwrite changes made from another tab.
    if(locked||JSON.stringify(read())!==JSON.stringify(entries)){
      feedback('Journal changed in another tab or the stored data is invalid. Reload before saving.',true);return false;
    }
    localStorage.setItem(key,JSON.stringify(validateArchive(next)));
    entries=next;
    render();return true;
  }catch{
    feedback('Unable to save. Check available browser storage and export a copy of your journal.',true);
    return false;
  }
}
function form(entry={}){
  editing=entry.id;
  $('log-target').value=entry.target||'';
  $('log-time').value=new Date(entry.time??Date.now()).toISOString().slice(0,16);
  $('notes').value=entry.notes||'';
  $('outcome').value=entry.status||'Planned';
  $('record').textContent=editing?'Update entry':'Save entry';
}
function select(entry){
  if(($('log-target').value||$('notes').value)&&!window.confirm('Replace the current form contents?'))return;
  form(entry);feedback('');
  $('session-log').scrollIntoView();
  $('log-target').focus({preventScroll:true});
}
function render(){
  const text=$('filter-text').value.trim().toLowerCase(),status=$('filter-result').value;
  const filtered=entries.filter(r=>(!status||r.status===status)&&(r.target+' '+r.notes).toLowerCase().includes(text));
  filtered.sort((a,b)=>b.time-a.time);
  $('download').disabled=!entries.length;
  $('journal-items').replaceChildren(...filtered.map(r=>{
    const node=el('article');
    const actions=el('div',null,'strip');
    const del=button('Delete',()=>{
      if(!window.confirm('Delete this entry for '+r.target+'?'))return;
      if(store(entries.filter(row=>row.id!==r.id))){
        if(editing===r.id)form();
        feedback('Entry deleted.');
      }
    });
    actions.append(button('Edit',()=>select(r)),del);
    node.append(el('span',utc(r.time)+' · '+r.status,'code'),el('h3',r.target),el('p',r.notes),actions);
    return node;
  }));
  if(!filtered.length)$('journal-items').append(el('p',entries.length?'No matching entries.':'Choose a window above or write your first entry.','note'));
}
$('log-form').onsubmit=e=>{
  e.preventDefault();
  const target=$('log-target').value.trim();
  if(!target)return feedback('Add a target or event.',true);
  const item={id:editing||crypto.randomUUID(),target,notes:$('notes').value.trim(),status:$('outcome').value,time:Date.parse($('log-time').value+'Z')};
  if(store([item,...entries.filter(row=>row.id!==item.id)])){
    $('filter-text').value=$('filter-result').value='';
    form();render();feedback('Saved on this device.');
  }
};
$('blank').onclick=()=>select({});
$('filter-text').oninput=$('filter-result').onchange=render;
$('download').onclick=()=>{
  const link=el('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(entries,null,2)],{type:'application/json'}));
  link.download='missionctrl-observations-'+date(Date.now())+'.json';
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
$('upload').onclick=()=>$('backup').click();
$('backup').onchange=async()=>{
  const file=$('backup').files[0];
  if(!file)return;
  $('backup').value='';
  try{
    if(file.size>10000000)throw Error();
    const imported=validateArchive(JSON.parse(await file.text()));
    const seen=new Set(entries.map(r=>r.id));
    const added=imported.filter(r=>{
      if(seen.has(r.id))return false;
      seen.add(r.id);return true;
    });
    if(store([...entries,...added]))feedback('Added '+added.length+' entries. Skipped '+(imported.length-added.length)+' duplicates.');
  }catch{feedback('Choose an unmodified MissionCtrl journal export under 10 MB.',true);}
};
form();
try{entries=read();}catch{locked=true;feedback('Cannot read saved entries. Browser storage may be blocked.',true);}
render();

function week(){
  const start=$('week-start').valueAsNumber;
  const id=$('week-location').value, location=id==='saved'?window.SITE_LOC:examples[id];
  if(!location){$('week-location').value='oslo';return week();}
  const target=$('subject').value;
  window.dispatchEvent(new CustomEvent('week-location',{detail:{place:location,target,example:id!=='saved'}}));
  if(!$('week-start').checkValidity()){
    $('week-summary').textContent='Choose a valid date between January 2000 and December 24, 2049.';
    $('plan-week').replaceChildren();return;
  }
  const place=location.name||'Saved location';
  $('week-summary').textContent=(id==='saved'?place:'Example sky over '+place)+' · Seven 24-hour intervals starting at 12:00 UTC. Select the longest qualifying window to draft a journal entry.';
  $('rules').textContent=(target==='Dark sky'?'Dark sky requires the Sun below −18° and the Moon below the horizon.':target+' must be at least 15° above the horizon with the Sun below −6°. Faint planets may require darker conditions and optical aid.')+
    ' Estimates use ten-minute samples. Clouds, terrain and artificial light are excluded. +1 means the following UTC date.';
  const rows=$('plan-week');
  const axis=el('div',null,'night-row'),ticks=el('div',null,'axis');
  for(const t of ['12','18','00','06','12'])ticks.append(el('span',t));
  axis.append(el('small','Start · UTC'),ticks,el('small','Longest window'));
  rows.replaceChildren(axis);
  for(let i=0;i<7;i++){
    const time=start+(i+.5)*day;
    const {states,best}=windowFor(time,location,target,skyMath);
    const row=el('div',null,'night-row');
    const chart=el('canvas');
    chart.width=576;chart.height=24;
    const ctx=chart.getContext('2d');
    states.forEach((state,index)=>{
      ctx.fillStyle=palette[state];ctx.fillRect(index*4,0,4,24);
      if(index%36===0){ctx.fillStyle='#ffffff80';ctx.fillRect(index*4,0,1,24);}
    });
    const format=t=>clock(t)+(date(t)!==date(time)?' +1':'');
    const text=best?format(best.start)+' – '+format(best.end):'No window';
    chart.setAttribute('role','img');
    chart.setAttribute('aria-label',label(time)+' · '+target+' · '+text);
    const action=button(text,()=>{
      const direction=target==='Dark sky'?'':elevation(target,best.peak,location,skyMath);
      const peak=direction?' Peak altitude in this window '+Math.round(direction.alt)+'° at '+utc(best.peak)+', azimuth '+Math.round(direction.az)%360+'°.':'';
      select({target,time:best.start,notes:place+(id==='saved'?'':' (example)')+' · Window ends '+utc(best.end)+'.'+peak});
    });
    action.disabled=!best;
    row.append(el('small',label(time)),chart,action);rows.append(row);
  }
}
for(const [state,name] of Object.entries({open:'Qualifying',day:'Daylight',dusk:'Twilight',moon:'Moon up at night',night:'Moon down at night'})){
  const item=el('span',name),swatch=el('i');
  swatch.style.background=palette[state];item.prepend(swatch);$('week-legend').append(item);
}
$('week-start').value=date(Date.now());
$('week-location').value=window.SITE_LOC?'saved':'oslo';
$('week-location').onchange=()=>{
  if($('week-location').value==='saved'&&!window.SITE_LOC)window.openLocOverlay();
  week();
};
$('subject').onchange=$('week-start').onchange=week;
$('tonight').onclick=()=>{$('week-start').value=date(Date.now());week();};
const prev=window.onLocationReady;
window.onLocationReady=loc=>{prev?.(loc);$('week-location').value='saved';week();};
window.addEventListener('plan-observation',e=>select(e.detail));
week();

// Transfer only a short-lived draft in this tab. Saving still requires the form.
if(location.hash==='#pass-draft'){
  try{
    const draft=JSON.parse(sessionStorage.getItem('mc.passDraft'));
    sessionStorage.removeItem('mc.passDraft');
    const age=Date.now()-draft.created;
    if(!(age>=0&&age<120000))throw Error('Expired');
    const [entry]=validateArchive([{...draft,id:'draft',status:'Planned'}]);
    select({target:entry.target,time:entry.time,notes:entry.notes});
    if(!locked)feedback('Pass ready to review. Save the entry to add it to your journal.');
  }catch{feedback('Draft unavailable. Select a pass again in the satellite planner.',true);}
  history.replaceState(null,'','#session-log');
  $('session-log').scrollIntoView();
}
