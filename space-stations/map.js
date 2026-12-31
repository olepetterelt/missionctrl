import {$,el,button,setQuery} from '../labs/common.js';
import {people} from '../astronauts/people.js';
import {stations,assigned,identify,walks,logFor} from './catalog.js';

const {watch,status,eventDate,eventUpcoming}=spaceData;
const feeds=new Map();
const params=new URLSearchParams(location.search);
const profiles=new Set(people.map(person=>person.name));
let key,selected;
function profile(name){
  if(!profiles.has(name))return document.createTextNode(name);
  const a=el('a',name);
  a.href='/astronauts/?item='+encodeURIComponent(name);
  return a;
}
function choose(name,user=true){
  const {modules,source,credit}=stations[key];
  const item=modules.find(m=>m[0]===name)||modules.find(m=>m[0]===stations[key].initial);
  selected=item[0];
  $('module-select').value=selected;
  for(const b of $('schematic').querySelectorAll('button'))b.setAttribute('aria-pressed',selected===b.dataset.module);
  $('module-name').textContent=selected;
  $('launched').textContent='First launched · '+item[4];
  $('function').textContent=item[5];
  $('reference').href=item[6]||source;
  $('reference').textContent=credit+' →';
  if(user)setQuery({station:key,module:selected});
  renderMap();
}
function openStation(id,name,user=true){
  key=id;
  const station=stations[id],diagram=$('schematic');
  const columns=id==='iss'?5:3,rows=id==='iss'?5:3;
  $('station-name').textContent=station.name;
  for(const k of Object.keys(stations))$(k).setAttribute('aria-pressed',k===id);
  diagram.style.gridTemplateColumns='repeat('+columns+', minmax(0,1fr))';
  diagram.style.gridTemplateRows='repeat('+rows+', 1fr)';
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('aria-hidden','true');
  diagram.replaceChildren(svg);
  $('module-select').replaceChildren();
  const short={Tranquility:'Node 3'};
  for(const [label,parent,x,y,year] of [...station.modules].sort((a,b)=>a[4]-b[4])){
    $('module-select').add(new Option(year+' · '+label,label));
    const b=button(label,()=>choose(label));
    b.dataset.module=label;
    if(short[label])b.dataset.long=short[label];
    b.style.gridColumn=x+1;b.style.gridRow=y+1;
    diagram.append(b);
    if(!parent)continue;
    const [,,px,py]=station.modules.find(m=>m[0]===parent);
    const line=document.createElementNS(ns,'line');
    for(const [attr,v] of Object.entries({x1:(x+.5)/columns,x2:(px+.5)/columns,y1:(y+.5)/rows,y2:(py+.5)/rows}))line.setAttribute(attr,v*100+'%');
    line.setAttribute('stroke','#627c98');line.setAttribute('stroke-width','4');svg.append(line);
  }
  choose(name,user);
}
function renderMap(){
  const payload=feeds.get('stationStatus');
  const station=payload?.data.find(s=>identify(s.name)===key);
  const {groups,other}=assigned(key,station?.vehicles);
  const count=station?.vehicles?.length||0;
  const incomplete=station&&(count!==station.docked||other.length>0);
  if(feeds.has('stationStatus')){
    status($('map-date'),payload);
    if(station)$('map-date').append(' · '+station.docked+' docked · '+(count-other.length)+' mapped by port');
    if(incomplete)$('map-date').append(' · The named vehicles and mapped ports do not fully match the docking count.');
  }
  for(const b of $('schematic').querySelectorAll('button')){
    const name=b.dataset.module,n=groups.get(name).length;
    b.toggleAttribute('data-last',!!payload?.stale);
    b.querySelector('span')?.remove();
    b.setAttribute('aria-label',name+(n?' · '+n+' vehicles reported':''));
    b.title=name;
    if(n)b.append(el('span',n));
  }
  const list=$('vehicles');
  list.replaceChildren(el('div',payload?.stale?'Last reported dockings':'Docking reports','code'));
  const vehicles=groups.get(selected);
  if(!vehicles.length)list.append(el('p',!feeds.has('stationStatus')?'Checking dockings…':!station?
    'Docking data unavailable.':incomplete?'No match in the partial list.':'No matching vehicle reported.'));
  for(const v of vehicles){
    const line=el('p',v.name);
    line.append(el('small',' · '+v.port));
    list.append(line);
  }
}
for(const id of Object.keys(stations))$(id).onclick=()=>openStation(id);
$('module-select').onchange=e=>choose(e.target.value);
openStation(params.get('station')==='tiangong'?'tiangong':'iss',params.get('module'),false);

const duration=n=>Math.floor(n/60)+' h '+String(n%60).padStart(2,'0')+' min';
$('show-walks').onclick=()=>{$('walks').open=true;};
function log(){
  const {events,minutes}=logFor($('eva-filter').value);
  $('time-outside').textContent=events.length+' outings · '+duration(minutes);
  $('eva-log').replaceChildren(...events.map(([date,time,a,b])=>{
    const tr=el('tr'),names=el('td');
    names.append(profile(a),' and ',profile(b));
    tr.append(el('td',date),names,el('td',duration(time)));
    return tr;
  }));
}
$('eva-filter').add(new Option('All spacewalkers',''));
for(const name of new Set(walks.flatMap(row=>row.slice(2))))$('eva-filter').add(new Option(name,name));
if([...$('eva-filter').options].some(o=>o.value===params.get('walker'))){
  $('eva-filter').value=params.get('walker');$('walks').open=true;
}
$('eva-filter').onchange=()=>{setQuery({walker:$('eva-filter').value});log();};
log();

function entry(title,detail,links=[]){
  const li=el('li');
  li.append(el('strong',title));
  if(detail)li.append(el('p',detail,'explorer-detail'));
  const actions=el('div',null,'explorer-actions');
  for(const [label,value] of links){
    if(!value||!feedLink(value))continue;
    const a=el('a',label);a.href=feedLink(value);actions.append(a);
  }
  if(actions.childElementCount)li.append(actions);
  return li;
}
function render(){
  renderMap();
  const crewData=feeds.get('crew');
  const noStation=crewData?.data.filter(person=>!identify(person.station))||[];
  $('station-extra').hidden=!noStation.length;
  $('station-extra').textContent=(crewData?.stale?'Last known roster':'Crew roster')+' · Station assignment unconfirmed here for '+noStation.map(p=>p.name).join(', ')+'.';
  for(const [id,config] of Object.entries(stations)){
    const station=feeds.get('stationStatus')?.data.find(s=>identify(s.name)===id);
    const list=$(id+'-entries');
    list.replaceChildren();
    const stamps=[];
    for(const [feed,label] of [['stationStatus','Dockings'],['crew','Crew'],['events','Schedule']]){
      if(!feeds.has(feed))continue;
      const part=el('span');
      status(part,feeds.get(feed));stamps.push(label+' · ',part,el('br'));
    }
    $(id+'-source').replaceChildren(...stamps);
    const crew=crewData?.data.filter(p=>identify(p.station)===id);
    const crewRow=entry(crewData?.stale?'Last reported crew':'Reported crew',!crew?
      (feeds.has('crew')?'Roster unavailable.':'Checking roster…'):!crew.length?'No assignments published.':
      [...new Set(crew.map(p=>p.expedition).filter(Boolean))].join(' · '));
    if(crew?.length){
      const roster=el('ul');
      for(const p of crew){
        const li=el('li');li.append(profile(p.name),['',p.role,p.agency].filter(x=>x!=null).join(' · '));roster.append(li);
      }
      crewRow.append(roster);
    }
    list.append(crewRow,entry('Docked spacecraft',station?station.docked+' reported docked':
      (feeds.has('stationStatus')?'Docking count unavailable.':'Checking dockings…'),station?[['Station record',station.url]]:[]));
    for(const v of station?.vehicles||[]){
      list.append(entry(v.name,[v.port,v.mission].filter(Boolean).join(' · '),[['Docking record',v.url]]));
    }
    if(station&&(station.vehicles?.length||0)<station.docked)list.append(entry('Docking list incomplete','Some visiting spacecraft have no published name.'));
    const upcoming=feeds.get('events')?.data.filter(r=>r.stations?.some(n=>identify(n)===id)&&eventUpcoming(r));
    list.append(entry('Upcoming events',!upcoming?(feeds.has('events')?'Schedule unavailable.':'Checking schedule…')
      :!upcoming.length?'No events published in the current schedule.':'Published times can change.'));
    for(const event of upcoming?.slice(0,6)||[]){
      list.append(entry(event.name,[eventDate(event.date,event.precision),event.type].filter(Boolean).join(' · '),
        [['Event details',event.url],['Webcast',event.webcast]]));
    }
  }
}
for(const name of ['stationStatus','crew','events'])watch(name,30,payload=>{feeds.set(name,payload);render();});
