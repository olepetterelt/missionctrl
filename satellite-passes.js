import {$,el,button,utc} from './labs/common.js';
import {freshOrbit,sampleOrbit,passes,included,bearing} from './satellites/prediction.js';
import {drawChart} from './satellites/chart.js';
import {calendar,passEvent} from './satellites/events.js';

const cities={
  newyork:{lat:40.71,lon:-74.01,name:'New York'},oslo:{lat:59.91,lon:10.75,name:'Oslo'},
  london:{lat:51.51,lon:-.13,name:'London'},tokyo:{lat:35.68,lon:139.69,name:'Tokyo'},
  sydney:{lat:-33.87,lon:151.21,name:'Sydney'},cape:{lat:-33.92,lon:18.42,name:'Cape Town'},
  quito:{lat:-.18,lon:-78.47,name:'Quito'}
};
const observer=$('pass-observer'),vehicle=$('vehicle'),slider=$('flight-time'),play=$('flight-play');
const clock=t=>new Date(t).toISOString().slice(11,19);
const day=t=>new Date(t).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short'});
const dir=p=>Math.round(p.el)+'° '+bearing(p.az);
let payload,rows=[],row,place,pass,animation,calculated=0,lastKey='',predictions=[];
let preferred=new URLSearchParams(location.search).get('sat')||'25544';
function observers(){
  observer.replaceChildren(new Option(window.SITE_LOC?.name||'Set my location…','saved'));
  for(const [id,site] of Object.entries(cities))observer.add(new Option(site.name+' · example',id));
  observer.value=window.SITE_LOC?'saved':'newyork';
}
function stop(){
  cancelAnimationFrame(animation);animation=0;
  play.textContent='Play 20×';
}
function inspect(index){
  slider.value=index;
  const p=pass.points[index];
  const readout=clock(p.time)+' UTC · '+dir(p)+' · Az '+Math.round(p.az)%360+'° · '+Math.round(p.km)+' km';
  $('flight-position').textContent=readout;
  slider.setAttribute('aria-valuetext',readout);
  $('flight-light').textContent=(p.light?'Sunlit':'In Earth’s shadow')+' · Sun '+p.altitude.toFixed(1)+'°';
  drawChart($('sky-track'),pass,index);
}
slider.oninput=()=>{stop();inspect(Number(slider.value));};
play.onclick=()=>{
  if(animation)return stop();
  let start;
  const from=slider.value===slider.max?0:Number(slider.value);
  play.textContent='Pause';
  function tick(now){
    // Frame timestamps can predate the click handler on a busy display.
    start??=now;
    const i=Math.min(Number(slider.max),from+Math.floor((now-start)/50));
    if(Number(slider.value)!==i)inspect(i);
    if(i>=Number(slider.max))return stop();
    animation=requestAnimationFrame(tick);
  }
  animation=requestAnimationFrame(tick);
};
function choose(next){
  const previousTime=pass?.start===next.start?pass.points[Number(slider.value)]?.time:null;
  stop();pass=next;
  $('flight-msg').textContent='';
  for(const b of $('flight-list').children)b.setAttribute('aria-pressed',String(b.dataset.time===String(pass.start)));
  const {points,peak,start,end,windows}=pass;
  $('flight-title').textContent=day(start)+' · '+row.name+' · UTC';
  const w=windows.find(w=>w.end>Date.now());
  $('flight-badge').textContent=w?'Possible sighting · '+clock(w.start)+' – '+clock(w.end):
    windows.length?'Sighting window ended':points.every(p=>!p.light)?'In Earth’s shadow':points.every(p=>p.altitude> -6)?'Sky too bright':'No sustained viewing window';
  $('flight-badge').classList.toggle('possible',!!w);
  slider.max=points.length-1;
  $('flight-stops').replaceChildren(...[[points[0],'Start'],[peak,'Peak'],[points.at(-1),'End']].map(([p,title])=>{
    const i=points.indexOf(p),b=button('',()=>{stop();inspect(i);});
    b.append(el('small',title),el('strong',clock(p.time)),el('span',dir(p)));
    if(day(start)!==day(end))b.prepend(el('small',day(p.time)));
    return b;
  }));
  inspect(previousTime!=null?(previousTime-start)/1000:points.indexOf(peak));
}
function show(){
  stop();
  const now=Date.now(),saved=observer.value==='saved';
  const site=saved?window.SITE_LOC:cities[observer.value];
  row=rows.find(r=>String(r.id)===vehicle.value);
  const note=$('pass-note'),results=$('flight-results');
  results.hidden=true;
  spaceData.status($('pass-source'),payload);
  if(!row){note.textContent='Orbital data unavailable. Browse spacecraft below.';return;}
  if(!site){calculated=now;note.textContent='Select an example city or set your location.';return;}
  place=saved?(site.name||'Saved location'):site.name+' (example)';
  if(!freshOrbit(row.epoch,now)){calculated=now;note.textContent='Orbit epoch outside the prediction range. Select a different satellite.';return;}
  $('pass-source').append(' · NORAD '+row.id+' · Epoch '+utc(Date.parse(row.epoch))+' · SGP4 estimates');
  const key=[site.lat,site.lon,row.id,row.epoch,$('ahead').value].join('/');
  if(lastKey!==key||now-calculated>5*60000){
    try{
      const sample=sampleOrbit(row.elements,site,window.satellite,window.skyMath);
      predictions=passes(sample,now,Number($('ahead').value));
      lastKey=key;calculated=now;
    }catch{calculated=now;note.textContent='Orbit calculation unavailable. Try another satellite or reload.';return;}
  }
  const matches=included(predictions,now,Number($('elevation').value),$('lighting').value==='dark');
  note.textContent=place+' · '+(matches.length?matches.length+(matches.length===1?' pass':' passes')+' above 10° · '+matches.filter(p=>p.windows.some(w=>w.end>now)).length+' with possible sightings · UTC':
    'No matching passes. Try a lower peak, all lighting conditions or a longer interval.');
  if(!matches.length)return;
  results.hidden=false;
  $('flight-list').replaceChildren(...matches.map(p=>{
    const b=button('',()=>choose(p));
    b.dataset.time=p.start;
    const w=p.windows.some(w=>w.end>now);
    b.append(el('strong',(p.start<now?'Ongoing':day(p.start)+' · '+clock(p.start).slice(0,5))+' · '+dir(p.peak)),
      el('small',bearing(p.points[0].az)+' → '+bearing(p.points.at(-1).az)+(w?' · Possible sighting':' · Orbit only'),w?'possible':''));
    return b;
  }));
  choose(matches.find(p=>p.start===pass?.start)||matches[0]);
}
$('flight-calendar').onclick=()=>{
  const text=calendar(passEvent(row,pass,place),Number(row.id));
  if(!text)return show();
  const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));
  a.download='satellite-'+row.id+'-'+pass.start+'.ics';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
$('flight-plan').onclick=()=>{
  if(pass.end<=Date.now())return show();
  const {target,notes,start}=passEvent(row,pass,place);
  try{
    sessionStorage.setItem('mc.passDraft',JSON.stringify({target,notes,time:start,created:Date.now()}));
    location.assign('/observing-calendar/#pass-draft');
  }catch{$('flight-msg').textContent='Storage blocked. Use Save .ics to keep the pass.';}
};
observers();
observer.onchange=()=>{
  if(observer.value==='saved'&&!window.SITE_LOC)window.openLocOverlay();
  show();
};
for(const id of ['ahead','elevation','lighting'])$(id).onchange=show;
vehicle.onchange=()=>{preferred=vehicle.value;show();};
const previous=window.onLocationReady;
window.onLocationReady=loc=>{previous?.(loc);observers();if(payload)show();};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stop();else if(payload)show();
});
setInterval(()=>{
  if(document.hidden||!payload||animation||!row)return;
  const now=Date.now();
  const changed=t=>t<=now&&t>now-15000;
  if(now-calculated>5*60000||predictions.some(p=>changed(p.start)||changed(p.end)||p.windows.some(w=>changed(w.end))))show();
},15000);
spaceData.watch('stations',180,snapshot=>{
  payload=snapshot;
  rows=Array.isArray(snapshot?.data)?snapshot.data:[];
  vehicle.replaceChildren(...rows.map(r=>new Option(r.name,r.id)));
  vehicle.disabled=!rows.length;
  if(rows.some(r=>String(r.id)===preferred))vehicle.value=preferred;
  else if(!rows.length)vehicle.add(new Option('Unavailable',''));
  show();
});
