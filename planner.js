import {skySample,nightPlan,satelliteLook} from './night-window.js';
const root=document.querySelector('.night-plan');
const full=document.body.dataset.page==='sky';
const clock=t=>new Date(t).toISOString().slice(11,16);
let origin,location,offset=0,windowStart,windowEnd;
const states={day:'Daylight',twilight:'Twilight',moonlit:'Moon up',dark:'Moon down'};
root.innerHTML=`
  <div class="plan-head"><strong>Next 24 hours</strong><span class="plan-place"></span>
    <button class="change-place">Change location</button></div>
  <div class="plan-strip"></div>
  <div class="plan-axis"></div>
  <div class="plan-key"></div>
  <div class="plan-best"></div>
  ${full?'<div class="plan-tools"><button class="now">Now</button><input type="range" min="0" max="1440" step="5" value="0" aria-label="Minutes ahead on the sky chart"><button class="jump">Jump to window</button></div><div class="plan-readout"></div>':'<a href="/sky/">Explore the sky by time →</a>'}
  <p>Approximate UTC times. Dark intervals start when the Sun is 12° below the horizon. Clouds and terrain are excluded.</p>`;
const $=selector=>root.querySelector(selector);
$('.change-place').onclick=()=>window.openLocOverlay();
for(const [key,label] of Object.entries(states)){
  const item=document.createElement('span');
  item.className='state-'+key;
  item.textContent=label;
  $('.plan-key').append(item);
}
function renderTime(){
  if(!full)return;
  const time=offset?origin+offset*60000:Date.now();
  const sample=skySample(time,location,skyMath);
  const stamp=new Date(time).toISOString().slice(5,16).replace('T',' ')+' UTC';
  $('.plan-readout').textContent=stamp+' · '+states[sample.state]+' · Sun '+Math.round(sample.sun)+'° · Moon '+Math.round(sample.moon)+'°';
  $('input').setAttribute('aria-valuetext',stamp);
  $('input').value=offset;
  $('.plan-strip').style.setProperty('--position',offset/14.4+'%');
  window.chartTime=offset?time:null;
  window.drawSky();
}
function update(){
  const previous=origin+offset*60000;
  origin=Math.floor(Date.now()/300000)*300000;
  if(offset)offset=Math.max(0,Math.round((previous-origin)/300000)*5);
  location=window.SITE_LOC || {lat:59.9,lon:10.7,name:'Oslo · example'};
  $('.plan-place').textContent=location.name || 'Saved location';
  const {samples,moonless,night}=nightPlan(origin,location,skyMath);
  $('.plan-strip').replaceChildren(...samples.map(s=>{
    const segment=document.createElement('i');
    segment.className='state-'+s.state;
    segment.title=clock(s.time)+' UTC · '+states[s.state];
    return segment;
  }));
  $('.plan-axis').replaceChildren(...[0,6,12,18,24].map(hours=>{
    const mark=document.createElement('span');
    mark.textContent=clock(origin+hours*3600000);
    return mark;
  }));
  const best=moonless||night;
  if(best) {
    windowStart=best.start;windowEnd=best.end;
    $('.plan-best').textContent=(moonless?'Longest moonless interval':'Moonlit interval')+' · '+clock(best.start)+'–'+clock(best.end)+' UTC';
  }else $('.plan-best').textContent='No dark interval in the next 24 hours.';
  if(full)$('.jump').disabled=!best;
  renderTime();
}
if(full) {
  function seek(minutes) {
    offset=Math.min(1440,Math.max(0,Math.round(minutes/5)*5));
    renderTime();
  }
  $('.now').onclick=()=>seek(0);
  $('.jump').onclick=()=>seek(((windowStart+windowEnd)/2-origin)/60000);
  $('input').oninput=e=>seek(+e.target.value);
  $('.plan-strip').onclick=e=>{
    const box=e.currentTarget.getBoundingClientRect();
    seek((e.clientX-box.left)*1440/box.width);
  };
  const names=new Map([[25544,'ISS'],[48274,'Tiangong'],[20580,'Hubble'],[25994,'Terra'],[27424,'Aqua']]);
  let models=[];
  window.skySatellites=date=>models.flatMap(row=>{
    if(Math.abs(date.getTime()-row.epoch)>3*86400000)return [];
    const look=satelliteLook(row.model,date,location,window.satellite);
    return look?[{...look,name:row.name}]:[];
  });
  spaceData.watch('stations',180,payload=>{
    models=[];
    for(const row of payload?.data||[]){
      const name=names.get(+row.id),epoch=Date.parse(row.epoch);
      if(!name || !(epoch<=Date.now()+60000 && Date.now()-epoch<=3*86400000))continue;
      try{models.push({name,epoch,model:satellite.json2satrec(row.elements)});}catch{}
    }
    window.drawSky();
  });
}
const prior=window.onLocationReady;
window.onLocationReady=loc=>{prior?.(loc);update();};
update();
setInterval(()=>{if(!document.hidden)update();},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});
