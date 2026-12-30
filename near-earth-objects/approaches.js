import { $, button, el, stats, setQuery, utc } from '../labs/common.js';
import { upcoming, ld, au, extent } from './distances.js';

let data,chosen=new URLSearchParams(location.search).get('object');
const km=n=>Number.isFinite(n)?Math.round(n*au).toLocaleString('en-US')+' km':'—';
const lunar=n=>(n*ld).toFixed(2)+' LD';
const speed=n=>Number.isFinite(n)?n.toFixed(2)+' km/s':'—';
const time=t=>new Date(t).toLocaleString('en-GB',{timeZone:'UTC',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})+' UTC';
function details(row,save=false){
  chosen=row.name;
  if(save||new URLSearchParams(location.search).has('object'))setQuery({object:chosen});
  $('record').hidden=false;
  $('object').textContent=row.name;
  $('jpl').href='https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr='+encodeURIComponent(row.name);
  $('when').textContent='Nominal approach · ≈ '+utc(row.when);
  stats($('data'),[['Distance',km(row.distance)],['Lunar distances',lunar(row.distance)],['Minimum',km(row.minimumDistance)],['Maximum',km(row.maximumDistance)],['Relative speed',speed(row.velocity)],['Time ± (d h:m)',row.uncertainty||'—']]);
  $('timescale').textContent='Source epoch '+utc(row.when+69184).replace('UTC','TDB')+'. UTC display uses an approximate 69-second offset. JPL reports three-sigma uncertainties. Times show hours and minutes, with days prefixed when nonzero.';
  for(const b of $('approach-chart').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.name===chosen);
  if(save&&innerWidth<700)$('record').scrollIntoView({block:'center'});
}
function render(){
  const now=Date.now();
  const all=upcoming(data?.data||[],now);
  const sort=$('sort').value;
  const rows=all.filter(r=>r.distance*ld<=+$('limit').value).sort((a,b)=>sort==='velocity'?(b.velocity||0)-(a.velocity||0):a[sort]-b[sort]);
  const chart=$('approach-chart');
  $('record').hidden=true;
  $('overview').replaceChildren();
  if(!rows.length){
    chart.textContent=!data?'JPL data unavailable. The catalog links below remain available.':all.length?'No objects inside this distance filter.':'No upcoming approaches in the published seven-day window.';
    return;
  }
  const first=rows.reduce((a,b)=>a.when<b.when?a:b),near=rows.reduce((a,b)=>a.distance<b.distance?a:b);
  stats($('overview'),[['In view',rows.length+' of '+all.length],['Next pass',time(first.when)],['Closest object',near.name],['Closest pass',km(near.distance)]]);
  const max=extent(rows),percent=distance=>distance*ld/max*100+'%';
  chart.style.setProperty('--moon',100/max+'%');
  const axis=el('div',null,'track-row axis-row'),ticks=el('div',null,'axis');
  for(let i=0;i<=4;i++)ticks.append(el('span',String(max*i/4)));
  axis.append(el('small','Object'),ticks,el('small','Nominal'));
  const focused=document.activeElement?.dataset?.name;
  chart.replaceChildren(axis);
  for(const r of rows){
    const b=button('',()=>details(r,true));b.className='track-row';
    b.dataset.name=r.name;b.title=time(r.when);
    const rail=el('span',null,'rail');
    if(Number.isFinite(r.minimumDistance)&&Number.isFinite(r.maximumDistance)&&r.maximumDistance>=r.minimumDistance){
      const range=el('i');
      range.style.left=percent(r.minimumDistance);range.style.width=percent(r.maximumDistance-r.minimumDistance);
      rail.append(range);
    }
    const dot=el('b');dot.style.left=percent(r.distance);rail.append(dot);
    b.append(el('span',r.name),rail,el('span',lunar(r.distance)));chart.append(b);
    if(focused===r.name)b.focus({preventScroll:true});
  }
  details(rows.find(r=>r.name===chosen)||rows[0]);
}
$('limit').onchange=$('sort').onchange=render;
spaceData.watch('approaches',30,payload=>{
  data=payload;
  spaceData.status($('neos-source'),payload);
  render();
});
setInterval(()=>{if(!document.hidden)render();},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&data)render();});
