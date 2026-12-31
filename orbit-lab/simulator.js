import { $, stats, setQuery } from '../labs/common.js';
import { orbit, fromQuery, worlds, presets } from './physics.js';
import { diagram } from './drawing.js';

const params=new URLSearchParams(location.search);
let model=fromQuery(params),draw,frame,previous,playing=false;
let phase=Math.min(1,Math.max(0,Number(params.get('phase'))||0));
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const n=value=>Math.round(value).toLocaleString('en-US');
function clock(total){
  const seconds=Math.round(total);
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
}
for(const name in worlds)$('world').append(new Option(name));
presets.forEach(([,name],i)=>$('preset').append(new Option(name,i)));

function update(){
  const state=model.state(phase);
  $('phase').value=Math.round(phase*10000);
  $('elapsed').textContent=clock(model.period*phase)+' / '+clock(model.period);
  $('phase').setAttribute('aria-valuetext',$('elapsed').textContent);
  $('speed').textContent=state.speed.toFixed(2)+' km/s';
  $('height').textContent=n(state.altitude)+' km';
  $('gravity').textContent=state.gravity.toFixed(3)+' m/s²';
  draw?.(phase,state);
}
function resize(){
  draw=diagram($('scene'),$('curve'),model,update);
  update();
}
function save(){
  setQuery({body:model.name,low:model.low,high:model.high,phase:Number(phase.toFixed(4))});
  $('manual').hidden=true;
  $('copy').textContent='Copy orbit link';
}
function tick(now){
  if(!playing||document.hidden)return;
  if(previous!=null)phase=(phase+(now-previous)/(1000*Number($('rate').value)))%1;
  previous=now;
  update();frame=requestAnimationFrame(tick);
}
function play(value){
  cancelAnimationFrame(frame);previous=null;
  playing=value;
  $('play').textContent=value?'Pause':'Play';
  if(value)frame=requestAnimationFrame(tick);
}
function seek(value){
  play(false);phase=value;update();save();
}
function configure(newModel,reset=true){
  model=newModel;
  if(reset){play(false);phase=0;save();}
  const {name,low,high,period,e,a}=model;
  $('world').value=name;
  $('low').value=low;$('high').value=high;
  const index=presets.findIndex(([body,,l,h])=>name===body&&low===l&&high===h);
  $('preset').value=index===-1?'':String(index);
  $('headline').textContent=name+' · '+(low===high?'Circular orbit':'Elliptical orbit');
  $('more').textContent='Explore '+name+' →';
  $('more').href=name==='Moon'?'/atlas/?body=moon':'/planets/?item='+name;
  $('message').textContent=name==='Earth'&&low<160?'Very low Earth altitude. Atmospheric drag would make this orbit short-lived.':'Ideal model. Ignores atmosphere, terrain, rings and nearby moons.';
  stats($('summary'),[['Period',clock(period)],['Eccentricity',e.toFixed(4)],['Semi-major axis',n(a)+' km'],['Orbits / 24 h',(86400/period).toFixed(2)]]);
  $('scene').setAttribute('aria-label',name+' orbit with altitudes from '+low+' to '+high+' kilometers. Dots mark 24 equal time intervals.');
  const ratio=model.state(0).speed/model.state(.5).speed;
  $('insight').textContent=low===high?'Speed stays constant around a circular orbit. Raise the high point to see the difference.':'At the low point the spacecraft travels '+ratio.toFixed(ratio<1.01?4:2)+' times as fast as at the high point. Dots mark equal time intervals.';
  $('curve').setAttribute('aria-label',$('insight').textContent);
  resize();
}
function example(i){
  const [name,,low,high]=presets[i];
  configure(orbit(name,low,high));
}
$('play').onclick=()=>{play(!playing);if(!playing)save();};
$('phase').oninput=e=>seek(Number(e.target.value)/10000);
$('near').onclick=()=>seek(0);
$('far').onclick=()=>seek(.5);
$('preset').onchange=e=>{if(e.target.value!=='')example(Number(e.target.value));};
$('world').onchange=e=>configure(orbit(e.target.value,model.low,model.high));
$('configure').onsubmit=e=>{
  e.preventDefault();
  const low=$('low').valueAsNumber,high=$('high').valueAsNumber;
  if(low>high){
    $('message').textContent='High point must equal or exceed the low point. The previous orbit is still displayed.';
    $('high').focus();return;
  }
  configure(orbit($('world').value,low,high));
};
for(const id of ['low','high'])$(id).oninput=()=>{
  $('preset').value='';
  $('message').textContent='Apply the new altitudes to update the simulation.';
};
$('round').onclick=()=>{
  if(!$('low').reportValidity())return;
  $('high').value=$('low').value;
  $('configure').requestSubmit();
};
$('copy').onclick=async()=>{
  play(false);save();
  const url=location.href;
  try{await navigator.clipboard.writeText(url);$('copy').textContent='Link copied';}
  catch{$('manual').hidden=false;$('manual').value=url;$('manual').select();}
};
for(const [id,i] of [['blue',2],['orion',3]]){
  $(id).onclick=()=>{example(i);$('board').scrollIntoView();};
}
const parking=orbit('Earth',440,440),staging=orbit('Earth',555,555);
$('comparison').textContent='Blue Moon · '+clock(parking.period)+' per orbit. Orion · '+clock(staging.period)+'. Difference · '+n(staging.period-parking.period)+' seconds per orbit in this idealized model.';
configure(model,false);
new ResizeObserver(resize).observe($('scene'));
document.addEventListener('visibilitychange',()=>play(playing));
reduce.addEventListener('change',()=>{if(reduce.matches)play(false);});
if(!reduce.matches&&!params.has('phase'))play(true);
