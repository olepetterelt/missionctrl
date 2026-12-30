import { $, el, button } from '../labs/common.js';
import { sites } from './sites.js';
import { calendar, timed, change } from './calendar.js';

const key='missionctrl.launches.v1';
const zoneKey='missionctrl.launch-zone.v1';
const pad=n=>String(n).padStart(2,'0');
const format=(date,precision)=>/^Quarter [1-4]$/.test(precision)?precision+' · '+date.slice(0,4):spaceData.eventDate(date,precision);
const short=row=>({id:row.id,name:row.name,site:row.site,status:row.status,net:row.net,precision:row.precision});
function display(row) {
  const zone=$('zone').value;
  const tz=zone==='site'?sites.get(row.site)?.[2]:undefined;
  if(zone==='utc'||(zone==='site'&&!tz)||!['Second','Minute','Hour'].includes(row.precision))return format(row.net,row.precision);
  return new Date(row.net).toLocaleString('en-GB',{timeZone:tz,day:'numeric',month:'short',year:'numeric',hour:'2-digit',
    minute:row.precision==='Hour'?undefined:'2-digit',timeZoneName:'short'});
}
function download(rows) {
  const text=calendar(rows);
  if(!text)return;
  const a=el('a');
  a.href=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));
  a.download='missionctrl-launches.ics';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function remaining(row){
  if(!timed(row))return '';
  const diff=Date.parse(row.net)-Date.now();
  if(diff<=0)return 'Awaiting confirmation';
  return 'T−'+Math.floor(diff/86400000)+'d '+pad(Math.floor(diff/3600000)%24)+'h '+pad(Math.floor(diff/60000)%60)+'m';
}
function options(id,rows,label) {
  const value=$(id).value;
  $(id).replaceChildren(new Option(label,''),...[...new Set(rows.filter(Boolean))].sort().map(s=>new Option(s,s)));
  if(rows.includes(value))$(id).value=value;
}
let all=[],shown=[],counts=[],saved=new Map(),only=false,storage=true,selected,focus,opened=false;
function persist(){
  try{localStorage.setItem(key,JSON.stringify([...saved]));}
  catch{storage=false;}
}
function incoming(payload){
  const data=Array.isArray(payload?.data)?payload.data:[];
  for(const row of data){
    const old=saved.get(row.id);
    if(!old||payload.stale||payload.updatedAt<=old.updatedAt)continue;
    const item={id:row.id,name:row.name,site:row.pad?.location?.name||'',status:row.status?.name||'Unconfirmed',net:row.net,precision:row.net_precision?.name};
    const diff=change(old,item);
    const note=diff?diff+(old.site!==item.site?' · '+old.site+' → '+item.site:'')+' · '+format(old.net,old.precision)+' ('+old.status+') → '+format(item.net,item.precision)+' ('+item.status+')':old.note;
    saved.set(row.id,{...item,note,updatedAt:payload.updatedAt});
  }
  if(saved.size)persist();
  all=data.filter(r=>!['Success','Deployed','Failure','Partial Failure','In Flight'].includes(r.status?.abbrev)&&
    spaceData.eventUpcoming({date:r.net,end:r.window_end,precision:r.net_precision?.name})).map(r=>({
    id:r.id,name:r.name,provider:r.launch_service_provider?.name||'',vehicle:r.rocket?.configuration?.name||'',
    net:r.net,precision:r.net_precision?.name,status:r.status?.name||'Unconfirmed',updatedAt:payload.updatedAt,
    site:r.pad?.location?.name||'',webcast:feedLink(r.vid_urls?.[0]?.url),payload:r.mission?.name,desc:r.mission?.description,rocket:r.rocket?.configuration?.description
  })).sort((a,b)=>Date.parse(a.net)-Date.parse(b.net));
  spaceData.status($('launch-source'),payload);
  options('provider',all.map(r=>r.provider),'All providers');
  options('pad',all.map(r=>r.site),'All sites');
  render();
  if(selected)open(all.find(r=>r.id===selected.id)||saved.get(selected.id)||selected);
  if(!opened&&payload){
    const id=new URLSearchParams(location.search).get('launch');
    const match=all.find(r=>r.id===id);
    if(match){opened=true;open(match);}
    else if(id)$('launch-source').append(' · The linked launch is outside the published upcoming schedule.');
  }
}
function tick(){
  const next=all.find(r=>timed(r)&&Date.parse(r.net)>Date.now());
  $('nl-name').textContent=next?.name||'No timed launch confirmed';
  $('nl-detail').textContent=next?[display(next),next.vehicle,next.site].filter(Boolean).join(' · '):'';
  const seconds=next?Math.ceil((Date.parse(next.net)-Date.now())/1000):0;
  for(const [id,n,mod] of [['d',86400,Infinity],['h',3600,24],['m',60,60],['s',1,60]])$('cd-'+id).textContent=next?pad(Math.floor(seconds/n)%mod):'—';
  for(const [node,row] of counts)node.textContent=remaining(row);
}
function map(list){
  const groups=[];
  let count=0;
  for(const row of list) {
    const loc=sites.get(row.site);
    if(!loc)continue;
    count++;
    const [lat,lon]=loc;
    const x=(lon+180)/360,y=(90-lat)/180;
    let group=groups.find(g=>Math.hypot(x-g.x,(y-g.y)/2)<30/Math.max(235,$('site-map').clientWidth));
    if(!group){group={x,y,names:new Set(),count:0};groups.push(group);}
    group.names.add(row.site);group.count++;
  }
  $('site-map').replaceChildren(...groups.map(g=>{
    const names=[...g.names];
    const b=button(g.count,()=>{
      const i=names.indexOf($('pad').value);
      $('pad').value=names[i+1]||'';
      render();
    });
    b.style.left='clamp(13px,'+g.x*100+'%,100% - 13px)';
    b.style.top='clamp(13px,'+g.y*100+'%,100% - 13px)';
    b.title=names.join(' · ');
    b.setAttribute('aria-label',b.title+' · '+g.count+' launches');
    b.setAttribute('aria-pressed',names.includes($('pad').value));
    return b;
  }));
  $('map-key').textContent=count+' of '+list.length+' launches mapped before the site filter. Select a count to cycle nearby sites.';
}
function watchlist(){
  $('saved-only').textContent='Saved ('+saved.size+')';
  $('saved-only').setAttribute('aria-pressed',only);
  $('watchlist').hidden=!saved.size;
  $('saved-items').replaceChildren();$('updates').replaceChildren();
  for(const [id,row] of saved){
    const current=all.find(r=>r.id===id);
    const b=button(row.name,()=>open(current||row));
    $('saved-items').append(b);
    const note=[row.note,!current?'Outside current feed · last seen '+format(row.net,row.precision):''].filter(Boolean).join(' · ');
    if(note)$('updates').append(el('p',row.name+' · '+note));
  }
}
function render(){
  watchlist();
  const q=$('find-launch').value.trim().toLowerCase();
  const list=all.filter(r=>(!only||saved.has(r.id))&&(!$('provider').value||r.provider===$('provider').value)&&[r.name,r.payload,r.vehicle,r.site,r.provider].join(' ').toLowerCase().includes(q));
  map(list);
  shown=list.filter(r=>!$('pad').value||r.site===$('pad').value);
  $('match').textContent=shown.length+' of '+all.length+' launches';
  $('export').disabled=!calendar(shown);
  counts=[];
  $('launch-list').replaceChildren(...shown.map(r=>{
    const b=button('',()=>open(r));b.className='launch-row';b.style.cssText='width:100%;text-align:left;color:inherit;font:inherit';
    const content=el('div'),time=el('div','','launch-cd');
    content.append(el('div',(saved.has(r.id)?'★ ':'')+r.name,'launch-name'),el('div',[r.provider,r.vehicle,r.site].filter(Boolean).join(' · '),'launch-vehicle'));
    counts.push([time,r]);
    b.append(el('div',display(r),'launch-date'),content,el('span',r.status,'badge b-blue'),time);
    return b;
  }));
  if(!shown.length)$('launch-list').textContent=all.length?'No launches match these filters.':'No upcoming listings available.';
  tick();
}
function open(row){
  if(!selected)focus=document.activeElement;
  selected=row;
  const current=all.includes(row);
  $('m-name').textContent=row.name;
  $('m-provider').textContent=row.provider||'Saved record · outside the current schedule';
  $('m-badges').replaceChildren(...[row.status,row.vehicle,row.site].filter(Boolean).map(s=>el('span',s,'badge b-blue')));
  $('m-stats').replaceChildren(...[['Target',display(row)],['Payload',row.payload||'—']].map(([label,value])=>{
    const cell=el('div',null,'stat');cell.append(el('div',label,'stat-label'),el('div',value,'stat-val'));return cell;
  }));
  $('m-desc').textContent=row.desc||'No published description in the current feed.';
  if(row.webcast)$('m-desc').append(' ',externalFeedLink(row.webcast,'Watch webcast →'));
  $('m-rocket').textContent=row.rocket||row.vehicle||'—';
  $('save').textContent=saved.has(row.id)?'Remove from saved':'Save launch';
  $('save').disabled=!row.id;
  $('ics').disabled=!current||!calendar([row]);
  $('share').href='/launches/?launch='+encodeURIComponent(row.id);
  $('share').hidden=!current;
  $('save-note').textContent=!storage?'Device storage unavailable. Changes last until reload.':!current?'Last saved details. Current status unknown.':$('ics').disabled?'Calendar export requires a future target with minute or second precision.':'Calendar entries are tentative. Saved launch changes appear after the schedule refreshes.';
  $('modal').classList.add('open');
  document.querySelector('.modal-close').focus();
}
function close(){
  selected=null;$('modal').classList.remove('open');
  if(focus?.isConnected)focus.focus({preventScroll:true});
  else $('find-launch').focus({preventScroll:true});
}
export function install(){
  try{
    saved=new Map(JSON.parse(localStorage.getItem(key)||'[]'));
    const zone=localStorage.getItem(zoneKey);
    if(['local','site'].includes(zone))$('zone').value=zone;
  }catch{storage=false;}
  $('save').onclick=()=>{
    const r=selected;
    if(saved.has(r.id))saved.delete(r.id);else saved.set(r.id,{...short(r),updatedAt:r.updatedAt});
    if(!saved.size)only=false;
    persist();render();
    if(all.includes(r))open(r);else close();
  };
  $('ics').onclick=()=>download([selected]);
  $('export').onclick=()=>download(shown);
  $('saved-only').onclick=()=>{only=!only;render();};
  $('reset').onclick=()=>{only=false;for(const id of ['provider','pad','find-launch'])$(id).value='';render();};
  $('zone').onchange=()=>{try{localStorage.setItem(zoneKey,$('zone').value);}catch{}render();};
  $('provider').onchange=$('pad').onchange=$('find-launch').oninput=render;
  document.querySelector('.modal-close').onclick=close;
  $('modal').onclick=e=>{if(e.target===$('modal'))close();};
  document.addEventListener('keydown',e=>{
    if(!selected||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape')close();
    if(e.key==='Tab'){
      const controls=[...$('modal').querySelectorAll('button:enabled,a[href]')].filter(n=>!n.hidden);
      if(e.shiftKey&&document.activeElement===controls[0]){e.preventDefault();controls.at(-1).focus();}
      else if(!e.shiftKey&&document.activeElement===controls.at(-1)){e.preventDefault();controls[0].focus();}
    }
  });
  new ResizeObserver(()=>{if(all.length)render();}).observe($('site-map'));
  watchlist();
  spaceData.watch('launches',15,incoming);
  setInterval(()=>{if(!document.hidden)tick();},1000);
}
