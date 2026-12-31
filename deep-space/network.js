import {hasEphemeris,contactNames} from './targets.js';
import { $, el, button, stats, setQuery, utc } from '../labs/common.js';
import { canvasContext, disk } from '../labs/geometry.js';
import { contacts, signalChanges, record } from '../mission-events.js';
import { pointing, duration, delayAt, bitrate } from './metrics.js';

const zones={Goldstone:'America/Los_Angeles',Madrid:'Europe/Madrid',Canberra:'Australia/Sydney'};
const names={...contactNames,ESCB:'ESCAPADE Blue',SOHO:'Solar and Heliospheric Observatory',STA:'STEREO A',SWFO:'Space Weather Follow On',MSL:'Curiosity',M20:'Perseverance',MRO:'Mars Reconnaissance Orbiter',ODY:'Mars Odyssey',
  JWST:'James Webb Space Telescope',ORX:'OSIRIS-APEX',EURC:'Europa Clipper',PSYC:'Psyche',VGR1:'Voyager 1',
  VGR2:'Voyager 2',JNO:'Juno',NHPC:'New Horizons',LRO:'Lunar Reconnaissance Orbiter',MVN:'MAVEN',
  CHDR:'Chandra',SPP:'Parker Solar Probe',IMAP:'IMAP',RST:'Nancy Grace Roman Space Telescope'};
const label=l=>names[l.name]||l.name||l.activity||'No reported signal';
const flow=l=>(l.rx?'↓ ':'')+(l.tx?'↑ ':'');
const query=new URLSearchParams(location.search);
let site=Object.hasOwn(zones,query.get('site'))?query.get('site'):'';
let data, all=[], events=[], paused=false, failed=false, busy=false, selected, generation=0;
let requestedContact=query.get('contact');
const cache=new Map();

function state() {
  const stale=!data||Date.now()-data.time>180000;
  $('feed-state').classList.toggle('fresh',!stale&&!paused&&!failed);
  const status=paused?'Updates paused':failed?'Report unavailable · retrying':stale?'Delayed report':'Station report';
  $('feed-state').textContent=status+(data?' · '+utc(data.time):'');
}
async function delay(id) {
  if(!hasEphemeris(id))return null;
  const stored=cache.get(id);
  if(stored?.pending)return stored.pending;
  const result=stored&&delayAt(stored,Date.now());
  if(result)return result;
  const pending=(async()=>{
    try {
      const res=await fetch('/dsn?id='+id,{signal:AbortSignal.timeout(11500)});
      if(!res.ok)throw Error();
      const entry=await res.json(), value=delayAt(entry,Date.now());
      cache.set(id,entry);
      return value;
    } catch {cache.delete(id);return null;}
  })();
  cache.set(id,{pending});return pending;
}
async function estimate() {
  const id=+$('destination').value;
  $('light').replaceChildren();
  $('basis').textContent='Checking the JPL ephemeris…';
  const value=await delay(id);
  if(id!==+$('destination').value)return;
  if(!value) {
    $('basis').textContent='No current Horizons estimate for this spacecraft. Try another destination.';
    return;
  }
  stats($('light'),[['One way',duration(value)],['Two way',duration(value*2)],['Approx. path',(value*299792.458/1e6).toLocaleString('en-US',{maximumSignificantDigits:5})+' million km']]);
  $('basis').textContent='Estimate at '+utc(Date.now())+' · '+$('destination').selectedOptions[0].text;
}
if(Array.from($('destination').options).some(o=>o.value===query.get('craft')))$('destination').value=query.get('craft');
$('destination').onchange=()=>{setQuery({craft:$('destination').value});estimate();};
estimate();

function sky() {
  const {ctx,w,h}=canvasContext($('skyplot'));
  const r=w/2-20;
  if(r<=0)return;
  ctx.translate(w/2,h/2);
  const gradient=ctx.createRadialGradient(0,0,0,0,0,r);
  gradient.addColorStop(0,'#192e47');gradient.addColorStop(1,'#0b121d');
  disk(ctx,0,0,r,gradient);
  ctx.lineWidth=1;ctx.strokeStyle='#314660';
  for(let i=1;i<=3;i++) {
    ctx.beginPath();ctx.arc(0,0,r*i/3,0,Math.PI*2);ctx.stroke();
  }
  ctx.fillStyle='#9db4cd';ctx.textAlign='center';ctx.font='11px monospace';
  for(let i=0;i<12;i++) {
    const [x,y]=pointing(i*30,0);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x*r,y*r);ctx.stroke();
    if(i%3===0)ctx.fillText('NESW'[i/3],x*(r+11),y*(r+11)+4);
  }
  ctx.fillText('30°',-14,-r*2/3-4);ctx.fillText('60°',-14,-r/3-4);
  $('skyplot').setAttribute('aria-label','No antenna selected');
  if(!selected)return;
  for(const link of [...data.links,selected]) {
    if(link.site!==selected.site||link.az==null||link.el==null)continue;
    const [u,v]=pointing(link.az,link.el);
    if(link===selected){
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(u*r,v*r);ctx.strokeStyle='#74edcc';ctx.lineWidth=2;ctx.stroke();
      disk(ctx,u*r,v*r,12,'#64ffd733');
      $('skyplot').setAttribute('aria-label',link.dish+' azimuth '+link.az+'°, elevation '+link.el+'°');
    }
    disk(ctx,u*r,v*r,link===selected?5:3,link===selected?'#74edcc':'#8ab5ff');
  }
}
new ResizeObserver(sky).observe($('skyplot'));
async function detail(link) {
  selected=link;
  sky();
  $('target').textContent=link?label(link):'No matching antennas';
  $('complex').textContent=link?link.site+' / '+link.dish:'Antenna pointing';
  $('latency').textContent='';
  $('telemetry').replaceChildren();
  if(!link)return;
  const angle=v=>v==null?'—':v+'°';
  stats($('telemetry'),[['Azimuth',angle(link.az)],['Elevation',angle(link.el)],['Downlink',bitrate(link.rate)],['Bands',[...link.bands].join(' · ')||'—']]);
  if(!link.name)return;
  $('latency').textContent='Checking light time…';
  const value=await delay(link.id);
  if(link===selected)$('latency').textContent=value?'Current one-way estimate · '+duration(value)+' · JPL Horizons':'Light time unavailable for this contact.';
}
function filterSite(next) {
  site=next;setQuery({site,contact:null});render();
}
function render() {
  if(!data)return;
  const mode=$('filter').value;
  const active=data.links.filter(l=>!site||site===l.site);
  const visible=all.filter(l=>(!site||site===l.site)&&(mode==='all'||(mode==='active'?l.name:l[mode])));
  const chosen=visible.find(l=>l.key===(selected?.key||requestedContact))||visible[0];
  requestedContact=null;
  const focus=document.activeElement?.dataset.link;
  $('all').setAttribute('aria-pressed',!site);
  $('complexes').replaceChildren(...data.sites.map(name=>{
    const links=data.links.filter(l=>l.site===name);
    const b=button('',()=>filterSite(name));
    b.setAttribute('aria-pressed',site===name);
    const top=el('span',null,'strip spread');
    top.append(el('strong',name),el('time',new Date(data.time).toLocaleTimeString('en-GB',{timeZone:zones[name]||'UTC',hour:'2-digit',minute:'2-digit'})+' local'));
    const count=new Set(links.map(l=>l.dish)).size;
    b.append(top,el('small',count+(count===1?' dish':' dishes')+' linked'),el('strong',bitrate(links.reduce((n,l)=>n+l.rate,0))));
    return b;
  }));
  stats($('totals'),[['Spacecraft',new Set(active.map(l=>l.name)).size],['Active links',active.length],['Receiving',active.filter(l=>l.rx).length],
    ['Transmitting',active.filter(l=>l.tx).length],['Total downlink',bitrate(active.reduce((n,l)=>n+l.rate,0))]]);
  $('dishes').replaceChildren(...visible.map(link=>{
    const b=button('',()=>{
      for(const node of $('dishes').children)node.setAttribute('aria-pressed',node===b);
      setQuery({contact:link.key});
      detail(link);
      if(innerWidth<801)$('complex').scrollIntoView({block:'center'});
    });
    b.dataset.link=link.key;
    b.setAttribute('aria-pressed',link===chosen);
    b.append(el('small',link.dish+' · '+link.site),el('strong',label(link)),
      el('span',link.name?flow(link)+[...link.bands].join('/')+' · '+bitrate(link.rate):'No active link','signal'));
    return b;
  }));
  if(!visible.length)$('dishes').append(el('p','No contacts match this selection. Try all antennas.'));
  if(focus)Array.from($('dishes').children).find(b=>b.dataset.link===focus)?.focus({preventScroll:true});
  detail(chosen);
}
function antennas(doc,next) {
  const result=[];
  let name;
  for(const node of doc.documentElement.children) {
    if(node.tagName==='station')name=node.getAttribute('friendlyName');
    if(node.tagName!=='dish'||!name)continue;
    const dish=node.getAttribute('name');
    const links=next.links.filter(l=>l.dish===dish&&l.site===name);
    if(!links.length)links.push({site:name,dish,key:name+'/'+dish,bands:[],activity:node.getAttribute('activity')});
    const angle=key=>node.getAttribute(key)?.trim()&&Number.isFinite(+node.getAttribute(key))?+node.getAttribute(key):null;
    for(const link of links) {
      link.az=angle('azimuthAngle');link.el=angle('elevationAngle');result.push(link);
    }
  }
  return result;
}
async function refresh() {
  if(busy||document.hidden||paused)return;
  busy=true;
  const id=generation;
  try {
    const res=await fetch('/dsn',{signal:AbortSignal.timeout(12500)});
    if(!res.ok)throw Error();
    const doc=new DOMParser().parseFromString(await res.text(),'application/xml');
    const next=contacts(doc);
    if(!next||next.time>Date.now()+120000)throw Error();
    if(id!==generation)return;
    failed=false;
    if(data&&next.time<=data.time)return;
    all=antennas(doc,next);
    for(const item of signalChanges(data,next))events=record(events,item);
    data=next;
    $('network-log').replaceChildren(...events.map(item=>{
      const li=el('li',item.message);
      li.prepend(el('time',new Date(item.time).toISOString().slice(11,19)));return li;
    }));
    render();
  } catch {
    failed=true;
    if(!data)$('dishes').textContent='No report available. The light travel tool below uses a separate JPL feed.';
  } finally {
    busy=false;state();
    if(id!==generation&&!paused)refresh();
  }
}
$('filter').onchange=render;
$('all').onclick=()=>filterSite('');
$('pause').onclick=()=>{
  generation++;paused=!paused;
  $('pause').textContent=paused?'Resume':'Pause updates';
  $('refresh').disabled=paused;
  state();if(!paused){refresh();estimate();}
};
$('refresh').onclick=()=>{refresh();estimate();};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!paused){refresh();estimate();}});
setInterval(refresh,30000);
setInterval(()=>{if(!document.hidden&&!paused)estimate();},300000);
refresh();
