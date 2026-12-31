import {$,button,el,setQuery,stats} from '../labs/common.js';
import {stations,identify,logFor} from '../space-stations/catalog.js';
import {byName,profiles,comparison,facts,time} from './model.js';

const params=new URLSearchParams(location.search);
let selected=comparison(params);
const modal=$('modal');
function link(label,url){
  const a=el('a',label);a.href=url;return a;
}
function profileButton(p){
  const b=button(p.name,()=>openProfile(p));
  b.className='link';
  return b;
}
function showRoster(payload){
  spaceData.status($('crew-status'),payload);
  const crew=$('crew');
  crew.replaceChildren();
  $('roster-title').textContent=payload?.stale?'Last reported crew':'Crew in orbit';
  if(!payload)return;
  for(const key of ['iss','tiangong',undefined]){
    const people=payload.data.filter(p=>identify(p.station)===key);
    if(!people.length)continue;
    const group=el('div'),list=el('ul');
    const head=el('h3');
    if(key)head.append(link(stations[key].name,'/space-stations/?station='+key));
    else head.append('Station unconfirmed');
    head.append(' · '+people.length);
    group.append(head,el('small',[...new Set(people.map(p=>p.expedition).filter(Boolean))].join(' · ')),list);
    for(const p of people){
      const person=byName(p.name),li=el('li');
      const href=feedLink(p.url);
      li.append(person?profileButton(person):href?link(p.name,href):el('span',p.name),
        el('small',[p.agency,p.role].filter(Boolean).join(' · ')));
      list.append(li);
    }
    crew.append(group);
  }
  if(!payload.data.length)crew.append('No crew entries in this report.');
}
function openProfile(p){
  setQuery({item:p.name});
  $('m-name').textContent=p.name;
  $('m-agency').textContent=[p.agency,p.country,p.born?'Born '+p.born:''].filter(Boolean).join(' · ');
  $('m-role').textContent=[p.craft==='—'?'':p.craft,p.role,p.craft==='Artemis III'?'Assigned':''].filter(Boolean).join(' · ');
  stats($('m-stats'),facts(p));
  $('m-bio').textContent=p.bio;
  const flights=$('m-flights');
  flights.replaceChildren();
  if(p.assignment)flights.append(el('p',p.assignment+' · Assignment excluded from completed totals.','note'));
  if(!p.flights.length)flights.append(el('p','No completed flights in this archive.','note'));
  for(const f of p.flights){
    const row=el('div'),label=el('span',f.mission);
    label.append(el('small',f.vehicle));
    row.append(el('span',f.year,'code'),label,el('span',time(f.days)));
    flights.append(row);
  }
  $('m-records').replaceChildren(...(p.records||[]).map(text=>el('p',text)));
  const links=$('links');
  links.replaceChildren();
  if(p.craft.startsWith('Artemis')){
    links.append(link(p.craft+' mission →','/artemis/?flight='+p.craft.split(' ')[1]));
    if(p.craft==='Artemis II')links.append(link('Replay flight →','/artemis-replay/?flight=II'));
  }
  if(p.craft==='Expedition 75'){
    const log=logFor(p.name);
    if(log.events.length)links.append(link('Spacewalks · '+log.events.length,'/space-stations/?walker='+encodeURIComponent(p.name)+'#walks'));
    links.append(link('Expedition 75','https://www.nasa.gov/mission/expedition-75/'));
  }
  if(p.craft==='ISS'||p.craft==='Expedition 75')links.append(link('ISS modules','/space-stations/'));
  if(p.source){
    const pdf=['Michael Fincke','Christina Koch','Victor Glover','Reid Wiseman'].includes(p.name);
    links.append(link('Source'+(pdf?' (PDF)':''),p.source));
  }
  modal.showModal();
  modal.scrollTop=0;
}
modal.addEventListener('close',()=>setQuery({item:null}));
modal.onclick=e=>{if(e.target===modal&&e.clientX>=0){
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
}};
function compare(p){
  if(selected.includes(p))selected=selected.filter(row=>row!==p);
  else if(selected.length<2)selected.push(p);
  refreshComparison();
}
function refreshComparison(){
  setQuery({a:selected[0]?.name,b:selected[1]?.name});
  $('compare').hidden=!selected.length;
  for(const b of document.querySelectorAll('.compare')){
    const active=selected.some(p=>p.name===b.dataset.name);
    b.textContent=active?'Remove from comparison':'Compare';
    b.setAttribute('aria-pressed',active);
    b.setAttribute('aria-label',b.textContent+' · '+b.dataset.name);
    b.disabled=!active&&selected.length===2;
  }
  const box=$('pair');
  box.replaceChildren();
  if(!selected.length)return;
  $('compare-heading').textContent=selected.length===1?selected[0].name+' · Choose another profile':'Flight comparison';
  if(selected.length===1)return;
  function row(label,field){
    const div=el('div');
    div.append(el('small',label),...selected.map(field));
    box.append(div);
  }
  row('Profile',profileButton);
  row('Agency',p=>el('span',p.agency));
  facts(selected[0]).forEach(([name],i)=>row(name,p=>el('span',facts(p)[i][1])));
  row('First completed flight',p=>el('span',p.flights[0]?.year??'—'));
}
function render(){
  const list=profiles($('group').value,$('filter').value,$('sort').value);
  $('count').textContent=list.length?list.length+' profile'+(list.length===1?'':'s'):'No matches. Try a different mission or clear the filters.';
  $('astro-grid').replaceChildren(...list.map(p=>{
    const card=el('div',null,'astro-card');
    const open=button('',()=>openProfile(p));open.className='open';
    const values=el('span',null,'card-facts');
    for(const [key,value] of facts(p)){
      const block=el('span');
      block.append(el('small',key),String(value));values.append(block);
    }
    open.append(el('strong',p.name),el('small',[p.agency,p.craft==='—'?p.country:p.craft,p.role].join(' · ')),values);
    const toggle=button('Compare',()=>compare(p));toggle.className='compare';toggle.dataset.name=p.name;
    card.append(open,toggle);
    return card;
  }));
  refreshComparison();
}
$('filter').oninput=$('group').onchange=$('sort').onchange=render;
$('clear-compare').onclick=()=>{selected=[];refreshComparison();};
$('reset').onclick=()=>{$('filter').value=$('group').value='';$('sort').value='default';render();};
render();
const initial=byName(params.get('item'));
if(initial)openProfile(initial);
spaceData.watch('crew',30,showRoster);
