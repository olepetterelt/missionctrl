import {$,el,button,utc} from '../labs/common.js';
import {hour,grid,outlook,bestWindow} from './forecast.js';
let place,target,example,query,request,archive,slots,chosen=0;
const valid=()=>archive&&Date.now()-archive.updated<12*hour;
const short=t=>utc(t).slice(5,16);
const put=(id,text)=>$(id).textContent=text;
function reset(){
  request?.abort();request=archive=slots=null;
  $('weather-data').hidden=true;$('check-sky').disabled=false;
  put('weather-status','No forecast requested.');
  put('check-sky','Load forecast');
}
function select(i){
  chosen=i;
  const {time,forecast:f,open}=slots[i];
  [...$('forecast-strip').children].forEach((b,n)=>b.setAttribute('aria-pressed',i===n));
  put('hour-readout',short(time)+' UTC · '+(f?[
    Math.round(f.cloud)+'% cloud',f.temp==null?'Temperature unknown':f.temp+' °C',
    f.wind==null?'Wind unknown':f.wind+' m/s wind',f.rain==null?'Precipitation unknown':f.rain+' mm precipitation'
  ].join(' · '):'Forecast gap')+' · '+open.filter(Boolean).length*10+' min meet the sky criteria');
}
function render(){
  if(!archive)return;
  if(!valid()){
    reset();put('weather-status','This forecast has expired. Load a new forecast.');return;
  }
  const prior=slots?.[chosen]?.time;
  slots=outlook(archive.rows,Date.now(),place,target,skyMath);
  const limit=Number($('cloud-limit').value),dry=$('no-rain').checked;
  const best=bestWindow(slots,limit,dry);
  $('weather-data').hidden=false;
  $('forecast-strip').replaceChildren(...slots.map(({time,forecast:f,open},i)=>{
    const b=button(short(time).slice(6,8),()=>select(i));
    const text=short(time)+' UTC · '+(f?Math.round(f.cloud)+'% cloud':'Unavailable');
    b.title=text;b.setAttribute('aria-label',text);
    b.style.setProperty('--cloud',(f?.cloud??0)+'%');
    b.classList.toggle('gap',!f);
    b.classList.toggle('match',!!f&&f.cloud<=limit&&(!dry||f.rain===0)&&open.some(Boolean));
    return b;
  }));
  const index=slots.findIndex(s=>s.time===prior);
  select(index>=0?index:best?Math.floor((best.start-slots[0].time)/hour):0);
  put('weather-status','MET Norway · Updated '+utc(archive.updated)+' · '+slots.filter(s=>s.forecast).length+' of 48 hourly forecasts');
  put('suggestion',best?target+' · '+short(best.start)+' to '+short(best.end)+' UTC · Up to '+Math.round(best.peakCloud)+'% cloud':
    'No matching interval in the available forecast. Try a different target or cloud limit.');
  $('plan-weather').hidden=!best;
  $('plan-weather').onclick=()=>{
    if(!valid()||Date.now()>=best.start)return render();
    window.dispatchEvent(new CustomEvent('plan-observation',{detail:{time:best.start,target,
      notes:(place.name||'Saved location')+(example?' (example)':'')+' · Ends '+utc(best.end)+'. MET Norway forecast updated '+utc(archive.updated)+', up to '+Math.round(best.peakCloud)+'% cloud. Recheck before observing.'}}));
  };
}
window.addEventListener('week-location',e=>{
  const next=e.detail;
  if(place!==next.place||example!==next.example||query!==grid(next.place))reset();
  ({place,target,example}=next);
  query=grid(place);
  put('weather-place',(place.name||'Saved location')+(example?' · Example':'')+' · '+target);
  if(!request)$('check-sky').disabled=!query;
  render();
});
$('check-sky').onclick=async()=>{
  if(!query||request)return;
  const controller=request=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  $('check-sky').disabled=true;
  put('weather-status','Checking the forecast…');
  try{
    const r=await fetch('/conditions?'+query,{signal:controller.signal});
    if(!r.ok)throw Error();
    const data=await r.json();
    if(controller!==request)return;
    if(!Array.isArray(data.rows)||!data.rows.length||!Number.isFinite(data.updated))throw Error();
    archive=data;
    put('check-sky','Refresh');
    render();
  }catch{
    if(controller!==request)return;
    reset();
    put('weather-status','Forecast unavailable. The seven-night sky chart still works.');
  }finally{
    clearTimeout(timeout);
    if(request===controller){request=null;$('check-sky').disabled=false;}
  }
};
$('cloud-limit').onchange=$('no-rain').onchange=render;
function update(){
  if(!document.hidden&&slots&&(!valid()||slots[0].time<Date.now()))render();
}
document.addEventListener('visibilitychange',update);
setInterval(update,60000);
