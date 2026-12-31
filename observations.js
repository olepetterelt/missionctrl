import { viewingWindow } from './meteor-window.js';

const $ = id=>document.getElementById(id);
const dashboard = !!$('meteor-list');
const list = $('meteor-list') || $('meteors-entries');
const note = $('meteor-note') || $('meteors-source');
const day = new Intl.DateTimeFormat('en-GB',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const time = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC'});
let seed, published;
function render() {
  const now = Date.now(), location = window.SITE_LOC;
  const years = {...seed,...published};
  const upcoming = Object.values(years).flat().filter(row=>Date.parse(row.date)+86400000>now)
    .sort((a,b)=>a.date.localeCompare(b.date)).slice(0,dashboard?3:9);
  list.replaceChildren();
  for (const shower of upcoming) {
    const row = feedElement(dashboard?'div':'li','met-item','');
    const rate = shower.zhr==='Var'?'Variable rate':'ZHR '+shower.zhr;
    row.append(feedElement('strong','',shower.name),
      feedElement('div','explorer-detail stamp','Peak '+day.format(Date.parse(shower.date))+' · '+rate));
    if (location) {
      const interval = viewingWindow(shower,location,now,skyMath);
      row.append(feedElement('div','explorer-detail',interval ?
        'Approx. '+time.format(interval.start)+' – '+time.format(interval.end)+' UTC' : 'No qualifying window near peak'));
      if (!dashboard && interval && $('session-log')) {
        const action = feedElement('button','explorer-button','Add to journal');
        action.type = 'button';
        action.onclick = () => window.dispatchEvent(new CustomEvent('plan-observation',{detail:{
          target:shower.name, time:interval.start,
          notes:(location.name||'Selected location')+' · Window ends '+time.format(interval.end)+' UTC. '+rate+' under ideal conditions.'
        }}));
        row.append(action);
      }
    }
    list.append(row);
  }
  if (!upcoming.length) list.append(feedElement(dashboard?'p':'li','','No upcoming peaks in available editions.'));
  note.textContent = 'IMO · Peak dates in UTC. ZHR assumes ideal skies. ' +
    (location ? 'Windows near peak for '+(location.name||'this location')+' require Sun below −12° and radiant above 20°. Moonlight and clouds excluded. ' : '');
  for (const year of Object.keys(years).filter(y=>Number(y)>=new Date().getUTCFullYear())) {
    if (/^\d{4}$/.test(year)) note.append(externalFeedLink('https://www.imo.net/files/meteor-shower/cal'+year+'.pdf',year+' PDF'),' ');
  }
}
fetch('/data/showers.json').then(r=>r.json()).then(data=>{seed=data;render();}).catch(render);
spaceData.watch('showers',1440,payload=>{published=payload?.data;render();});
const previous = window.onLocationReady;
window.onLocationReady = location=>{previous?.(location);render();};
setInterval(()=>{if(!document.hidden)render();},600000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});

if (dashboard) spaceData.watch('exoplanets',1440,payload=>{
  $('planet-total').textContent = payload?.data.total.toLocaleString() ?? '—';
  spaceData.status($('planet-updated'),payload);
  const discoveries = $('planet-discoveries');
  discoveries.replaceChildren();
  for (const planet of payload?.data.discoveries.slice(0,5) ?? []) {
    const row = feedElement('li','','');
    row.append(externalFeedLink('https://exoplanetarchive.ipac.caltech.edu/overview/'+encodeURIComponent(planet.name),planet.name),
      feedElement('span','',planet.year));
    discoveries.append(row);
  }
  if (!discoveries.childElementCount) discoveries.append(feedElement('li','','No recent discoveries available.'));
});

if (dashboard) spaceData.watch('eclipses',1440,payload=>{
  spaceData.status($('eclipse-source'),payload);
  const kinds = {A:'Annular',T:'Total',P:'Partial',H:'Hybrid',N:'Penumbral'};
  const next = payload?.data.filter(row=>row.peak>Date.now()).slice(0,3) || [];
  $('eclipse-list').replaceChildren(...next.map(row => spaceData.item(
    [kinds[row.type],row.kind,'eclipse'].filter(Boolean).join(' '),
    day.format(row.peak)+' · Global maximum',row.url)));
  if (!next.length) $('eclipse-list').append(spaceData.item('Explore eclipse maps and guides','','https://eclipse.gsfc.nasa.gov/'));
});
