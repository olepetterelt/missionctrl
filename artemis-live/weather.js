import {$,el,stats,button,utc} from '../labs/common.js';
const unit=(n,suffix='')=>n==null?'—':n+suffix;
const sky={CLR:'Clear',SKC:'Clear',BKN:'Broken',FEW:'Few',SCT:'Scattered',OVC:'Overcast',VV:'Obscured'};
async function get(url){
  const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Unavailable');
  return response;
}
function monitor(refresh,minutes){
  let due=0,busy=false;
  async function run(){
    if(document.hidden||busy||due>Date.now())return;
    busy=true;
    try{await refresh();}finally{due=Date.now()+minutes*60000;busy=false;}
  }
  run();
  setInterval(run,60000);
  document.addEventListener('visibilitychange',run);
}
let report;
async function station(placeholder=false){
  let failed=false;
  if(!placeholder){
    try{report=await (await get('/pad-weather')).json();}catch{failed=true;}
  }
  if(!report?.time||Date.now()-report.time>21600000)report=null;
  const r=report||{};
  $('field').textContent=report?r.station+(r.station==='KTTS'?' · Shuttle Landing Facility':' · Cape Canaveral'):'Kennedy Space Center';
  stats($('instruments'),[
    ['Air temp',unit(r.temperature,' °C')],['Dew point',unit(r.dew,' °C')],
    ['Wind',unit(r.wind,' kt')],['Direction',r.heading==='VRB'?'Variable':r.wind===0?'Calm':unit(r.heading,'°')],
    ['Gust',unit(r.gust,' kt')],['Visibility',unit(r.visibility,' mi')],
    ['Sky cover',sky[r.cover]||'—'],['Altimeter',unit(r.pressure,' hPa')]
  ]);
  if(placeholder)return;
  $('observed').textContent=report?'NOAA · '+(failed||Date.now()-r.time>5400000?'Last report · ':'')+utc(r.time)+' · Nearby airfield only. Launch clearance comes from NASA.':'NOAA observation unavailable';
  $('raw').textContent=r.raw||'';
  $('metar').hidden=!r.raw;
}
station(true);
monitor(station,5);

let model,failed=false,selected;
const units={cloud:'%',wind:' m/s',rain:' mm',temp:' °C'};
function forecast(){
  const now=Date.now(),key=$('metric').value;
  const rows=model?.rows.filter(r=>r.time>=now&&r.time<=now+86400000)??[];
  const values=rows.map(r=>r[key]).filter(Number.isFinite);
  $('bars').replaceChildren();
  $('axis').replaceChildren();
  $('model').textContent=model?(failed?'Last forecast · ':'Issued ')+utc(model.updated):'';
  if(!values.length||now-model.updated>43200000){
    $('sample').textContent='Forecast unavailable for this measurement.';
    return;
  }
  const low=Math.min(0,...values),high=key==='cloud'?100:Math.max(1,...values);
  const format=r=>utc(r.time).slice(5)+' · '+unit(r[key],units[key]);
  const highlight=i=>{
    const r=rows[i];
    selected=r.time;
    Array.from($('bars').children,(b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    $('sample').textContent=format(r)+' · '+unit(r.temp,' °C')+' air · '+unit(r.wind,' m/s')+' wind';
    if(key==='wind'||key==='temp')$('sample').textContent=format(r)+' · '+unit(r.cloud,'%')+' clouds · '+unit(r.rain,' mm')+' rain';
  };
  for(const [i,r] of rows.entries()){
    const b=button('',()=>highlight(i));
    b.onfocus=b.onpointerenter=()=>highlight(i);
    b.setAttribute('aria-label',format(r));
    if(r[key]!=null){
      const bar=el('span');
      bar.style.height=Math.max(2,Math.abs(r[key])/(high-low)*100)+'%';
      bar.style.bottom=(Math.min(0,r[key])-low)/(high-low)*100+'%';
      b.append(bar);
    }
    $('bars').append(b);
  }
  for(const i of new Set([0,Math.floor(rows.length/2),rows.length-1]))$('axis').append(el('small',utc(rows[i].time).slice(11,16)));
  highlight(Math.max(0,rows.findIndex(r=>r.time===selected)));
}
$('metric').onchange=forecast;
monitor(async()=>{
  try{model=await (await get('/conditions?lat=28.6&lon=-80.6')).json();failed=false;}catch{failed=true;}
  forecast();
},15);
