import {hasEphemeris,contactNames} from './deep-space/targets.js';
import {record,contacts,signalChanges} from './mission-events.js';
import {setupBoards} from './wallboards.js';

const $=s=>document.querySelector(s);
const stopped=()=>document.hidden || document.body.classList.contains('paused');
const stamp=t=>new Date(t).toISOString().slice(0,19).replace('T',' ')+' UTC';
const node=(tag,text,cls)=>{
  const el=document.createElement(tag);
  if (cls) el.className=cls;
  el.textContent=text;
  return el;
};
let events=[];
function log() {
  const filter=$('#source').value;
  const rows=events.filter(e=>!filter || e.source===filter);
  $('#event-log').replaceChildren(...rows.map(({time,source,message})=>{
    const row=node('li','','log-'+source);
    const clock=node('time',stamp(time).slice(11,19));
    clock.dateTime=new Date(time).toISOString();
    clock.title=stamp(time);
    row.append(clock,node('b',source),node('span',message));
    return row;
  }));
  $('#log-summary').textContent=(rows.length?rows.length+(rows.length===1?' report':' reports'):'Waiting for reports')+' · UTC · This session';
}
$('#source').onchange=log;
window.recordMission=item=>{
  const next=record(events,item);
  if(next===events)return;
  events=next;
  if(!stopped())log();
};
earlyEvents.splice(0).forEach(window.recordMission);
log();

const names={...contactNames,MSL:'Curiosity',M20:'Perseverance',MRO:'Mars Reconnaissance Orbiter',ODY:'Mars Odyssey',
  JWST:'James Webb Space Telescope',ORX:'OSIRIS-APEX',EURC:'Europa Clipper',PSYC:'Psyche',VGR1:'Voyager 1',
  VGR2:'Voyager 2',JNO:'Juno',NHPC:'New Horizons',LRO:'Lunar Reconnaissance Orbiter',MVN:'MAVEN',
  CHDR:'Chandra',SPP:'Parker Solar Probe',IMAP:'IMAP',RST:'Nancy Grace Roman Space Telescope'};
const duration=seconds=>seconds<60?seconds.toFixed(2)+' s':Math.floor(seconds/60)+' min '+Math.floor(seconds%60)+' s';
const rate=n=>n>=1e6?+(n/1e6).toFixed(2)+' Mbps':n>=1e3?+(n/1e3).toFixed(2)+' kbps':n?n+' bps':'—';
const estimates=new Map();
let data,site,key,busy=false,failed=false;
async function lightTime(link,target) {
  if (!hasEphemeris(link.id)) return;
  const cache=estimates.get(link.id);
  const now=Date.now();
  let result=cache?.start<=now && now<cache.start+3600000 ? cache : null;
  if (!result) {
    try {
      const res=await fetch('/dsn?id='+link.id,{signal:AbortSignal.timeout(11000)});
      if(!res.ok)return;
      result=await res.json();
      if(!result.seconds?.every(n=>Number.isFinite(n) && n>0) || result.seconds.length!==2) return;
      estimates.set(link.id,result);
    } catch { return; }
  }
  const f=(now-result.start)/3600000;
  if(!target.isConnected || stopped() || !(f>=0 && f<=1))return;
  target.textContent='One-way ≈ '+duration(result.seconds[0]*(1-f)+result.seconds[1]*f)+' · JPL';
  target.title='Estimated downlink light time to Earth’s center from JPL Horizons';
}
function renderNetwork() {
  const status=$('#dsn-stamp'), detail=$('#signal-detail');
  if (!data) { status.textContent='NASA DSN unavailable · Retrying automatically';return; }
  const stale=failed || Date.now()-data.time>180000;
  status.textContent=(stale?'Last known · ':'NASA · ')+stamp(data.time);
  status.classList.toggle('old',stale);
  if(!data.sites.includes(site))site=data.links[0]?.site || data.sites[0];
  const links=data.links.filter(l=>l.site===site);
  const current=links.find(l=>l.key===key) || links[0];
  key=current?.key;
  const focused=document.activeElement?.dataset.contact;
  const scroll=$('.contact-list').scrollTop;
  $('.site-list').replaceChildren(...data.sites.map(name=>{
    const button=node('button',name);
    button.append(node('span',data.links.filter(l=>l.site===name).length));
    button.setAttribute('aria-pressed',String(site===name));
    button.dataset.contact=name;
    button.onclick=()=>{site=name;renderNetwork();};
    return button;
  }));
  $('.contact-list').replaceChildren(...links.map(link=>{
    const row=node('button','');
    row.dataset.contact=link.key;
    row.setAttribute('aria-pressed',String(link.key===key));
    const direction=(link.tx?'↑':'')+(link.rx?'↓':'');
    const signal=node('b',direction);
    signal.title=(link.tx?'Uplink ':'')+(link.rx?'Downlink':'');
    row.append(node('span',link.dish),signal,node('strong',link.name),node('span',rate(link.rate)));
    row.onclick=()=>{key=link.key;renderNetwork();};
    return row;
  }));
  $('.contact-list').scrollTop=scroll;
  if(focused) Array.from(document.querySelectorAll('[data-contact]')).find(el=>el.dataset.contact===focused)?.focus({preventScroll:true});
  detail.replaceChildren();
  if(!current) { detail.textContent='No active signals reported at '+site+'.';return; }
  const time=node('span','One-way —');
  detail.append(node('strong',names[current.name] || current.name),
    node('span',[...current.bands].join('/')+' band · '+current.elevation+'° elevation'),time);
  if(!stale)lightTime(current,time);
}
async function refresh() {
  if (busy || stopped())return;
  lastNetworkPoll=Date.now();
  busy=true;
  try {
    const res=await fetch('/dsn',{signal:AbortSignal.timeout(12000)});
    if (!res.ok)throw new Error();
    const next=contacts(new DOMParser().parseFromString(await res.text(),'application/xml'));
    if (stopped())return;
    if (!next || next.time>Date.now()+60000 || next.time<(data?.time||0))throw new Error();
    if (Date.now()-next.time<=180000)signalChanges(data,next).forEach(window.recordMission);
    data=next;
    failed=false;
  } catch {failed=true;}
  finally {busy=false;}
  if(!stopped()){
    window.dashboardFeeds?.set('dsn',{time:data?.time,stale:failed,links:data?.links});
    renderNetwork();
  }
}
// Leave the dedicated network instrument and wallboard at 45 s.
let lastNetworkPoll=0;
setInterval(()=>{
  if(stopped())return;
  if(document.body.classList.contains('wallboard')||Date.now()-lastNetworkPoll>=89000)refresh();
},45000);
for (const type of ['visibilitychange','consolechange'])document.addEventListener(type,()=>{
  if(!stopped()){log();refresh();}
});
refresh();
setupBoards();
