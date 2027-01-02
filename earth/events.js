import {fetchReports} from './reports.js';
import {cloudMap} from './cloud.js';

const types={
  quake:['Earthquakes','#ffce69'],
  storm:['Storm tracks','#7ff6fb'],
  fire:['Wildfires','#ff8455'],
  volcano:['Volcanoes','#ee9cff'],
  cloud:['Cloud cover','#dbeeff']
};
const date=t=>new Date(t).toISOString().slice(0,10);
const stamp=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
const day=86400000;
export function eventLayers(panel,options,invalidate,running){
  const list=panel.querySelector('.earth-list'),stage=panel.querySelector('.globe-stage');
  const features=document.querySelector('#observations');
  const root=features||document.createElement('div');
  if(!features)stage.after(root);
  root.classList.add('event-tools');
  root.innerHTML=`
    <div class="event-filters"></div>
    <div class="cloud-control" hidden><label>Aqua MODIS <select aria-label="Cloud observation day"></select></label>
      <span role="status"></span> <a href="https://worldview.earthdata.nasa.gov/">NASA Worldview ↗</a></div>
    <label class="min-quake" hidden>Earthquakes <select aria-label="Minimum magnitude">
      <option value="2.5">M2.5 and up</option><option value="4">M4 and up</option><option value="5">M5 and up</option><option value="6">M6 and up</option>
    </select></label>
    <div class="event-status" role="status"></div>
    <div class="event-results" hidden>
      <select aria-label="Select reported event"></select>
      <div class="event-meta"></div>
      <label class="track-time">Track position <input type="range" min="0" step="1"></label>
    </div>
    ${features?'<div class="event-scroll"></div>':'<a href="/earth/">Explore Earth observations →</a>'}
  `;
  const find=s=>root.querySelector(s),filters=find('.event-filters'),picker=find('.event-results select');
  const slider=find('.track-time input'),cloud=find('.cloud-control'),dates=cloud.querySelector('select');
  const status=find('.event-status'),records=new Map(),controls=new Map();
  const params=new URLSearchParams(location.search);
  for(const [key,[name,color]] of Object.entries(types)){
    const label=document.createElement('label');
    const input=document.createElement('input');
    input.type='checkbox';input.name=key;
    input.checked=!!features&&(params.has('layer')?params.getAll('layer').includes(key):key==='quake');
    label.style.color=color;
    label.append(input,name);
    list.lastElementChild.before(label);
    controls.set(key,input);
    if(features){
      const toggle=document.createElement('button');
      toggle.textContent=name;toggle.style.setProperty('--key',color);
      toggle.onclick=()=>input.click();
      filters.append(toggle);
      input.addEventListener('change',()=>toggle.setAttribute('aria-pressed',String(input.checked)));
      toggle.setAttribute('aria-pressed',String(input.checked));
    }
  }
  for(let i=1;i<=7;i++)dates.add(new Option(date(Date.now()-day*i)));
  const magnitude=find('.min-quake select');
  if([...dates.options].some(o=>o.value===params.get('date')))dates.value=params.get('date');
  if([...magnitude.options].some(o=>o.value===params.get('mag')))magnitude.value=params.get('mag');
  function link(){
    const url=new URL('/earth/',location.origin);
    for(const [key,input] of controls)if(input.checked)url.searchParams.append('layer',key);
    if(!url.searchParams.has('layer'))url.searchParams.set('layer','none');
    if(options.cloud)url.searchParams.set('date',dates.value);
    if(options.quake&&+magnitude.value>2.5)url.searchParams.set('mag',magnitude.value);
    if(!features)root.lastElementChild.href=url.href;
    else if(url.href!==location.href)history.replaceState(null,'',url);
  }
  magnitude.onchange=()=>{render();link();};
  let token=0,requested,active,events=[];
  async function loadCloud(){
    if(requested===dates.value)return;
    const id=++token;
    requested=dates.value;
    options.cloudPixels=null;
    invalidate();
    const message=cloud.querySelector('span');
    message.textContent='Retrieving cloud coverage…';
    try{
      const pixels=await cloudMap(requested);
      if(token!==id)return;
      options.cloudPixels=pixels;
      message.textContent='Brighter white means more cloud. Clear areas and missing observations are transparent.';
      invalidate();
    }catch{
      if(token!==id)return;
      requested=null;
      message.textContent='No image available. Try an earlier date.';
    }
  }
  dates.onchange=()=>{loadCloud();link();};
  function focus(aim){
    const meta=find('.event-meta');
    meta.replaceChildren();
    options.markers=events;
    options.highlight=active;
    if(!active){invalidate();return;}
    const point=active.points[+slider.value];
    options.point=point;
    const a=document.createElement('a');
    a.href=active.url||'https://earthquake.usgs.gov/';
    a.textContent=active.layer==='quake'?'USGS ↗':'NASA EONET record ↗';
    const depth=Number.isFinite(active.depth)?' · '+active.depth.toFixed(1)+' km depth':'';
    meta.append(stamp(point.time)+' · '+point.lat.toFixed(2)+'° lat, '+point.lon.toFixed(2)+'° lon'+depth+' ',a);
    invalidate(aim?point:undefined);
  }
  function select(event,aim=true){
    active=event;
    if(active){
      picker.value=String(events.indexOf(event));
      slider.max=String(event.points.length-1);slider.value=slider.max;
      slider.parentElement.hidden=event.points.length<2;
    }
    for(const row of root.querySelectorAll('.event-scroll button'))row.setAttribute('aria-pressed',String(events[+row.value]===active));
    focus(aim);
  }
  slider.oninput=()=>focus(true);
  picker.onchange=()=>select(events[+picker.value]);
  options.pick=select;
  function render(){
    const scroll=find('.event-scroll');
    scroll?.replaceChildren();status.replaceChildren();picker.replaceChildren();
    events=[];
    for(const [layer,input] of controls){
      if(!input.checked||layer==='cloud')continue;
      const record=records.get(layer);
      const line=document.createElement('div');
      line.style.color=types[layer][1];
      const {generated,error}=record||{};
      const rows=layer==='quake'?record?.events?.filter(e=>e.mag>=+magnitude.value):record?.events;
      const label=generated?'24 h ending '+stamp(generated):record?.saved?'NASA archive saved 2 Jan 2027':'NASA archive';
      line.textContent=types[layer][0]+' · '+(rows?rows.length+' · '+label:error?'Unavailable':'Loading…');
      if(error){
        const retry=document.createElement('button');
        retry.textContent='Retry';retry.onclick=()=>load(layer);line.append(' ',retry);
      }
      status.append(line);
      if(rows)events.push(...rows);
    }
    events.sort((a,b)=>b.points.at(-1).time-a.points.at(-1).time);
    events.forEach((event,i)=>{
      picker.add(new Option(event.title,i));
      if(!scroll)return;
      const row=document.createElement('button');
      row.value=i;row.onclick=()=>{select(event);if(stage.getBoundingClientRect().bottom<120)stage.scrollIntoView({block:"center"});};
      const label=document.createElement('span');
      label.style.color=types[event.layer][1];label.textContent=stamp(event.points.at(-1).time);
      row.append(label,event.title);scroll.append(row);
    });
    find('.event-results').hidden=!events.length;
    if(!events.includes(active))select(events[0],true);
    else {
      picker.value=String(events.indexOf(active));
      const selected=scroll?.children[picker.value];
      selected?.setAttribute('aria-pressed','true');
      focus(false);
    }
  }
  async function load(layer){
    records.set(layer,{});render();
    try{
      const data=await fetchReports(layer);
      for(const event of data.events)event.layer=layer;
      records.set(layer,data);
    }catch{records.set(layer,{error:true});}
    render();
  }
  return ()=>{
    if(!panel.classList.contains("show-globe")){root.hidden=true;return;}
    if(!running())return;
    root.hidden=!features&&![...controls.values()].some(input=>input.checked);
    magnitude.parentElement.hidden=!options.quake;
    cloud.hidden=!options.cloud;
    link();
    if(options.cloud)loadCloud();
    for(const [layer,input] of controls){
      if(layer!=='cloud'&&input.checked&&!records.has(layer))load(layer);
    }
    render();
  };
}
export function plotEvents(ctx,screen,layers){
  const hits=[];
  for(const event of layers.markers||[]){
    const selected=event===layers.highlight;
    const point=selected?layers.point:event.points.at(-1);
    const {x,y,visible}=screen(point);
    const color=types[event.layer][1];
    if(selected&&event.points.length>1){
      let pen=false;
      ctx.beginPath();ctx.strokeStyle="#043c56";ctx.lineWidth=4;
      for(const pos of event.points){
        const p=screen(pos);
        if(p.visible)pen?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);
        pen=p.visible;
      }
      ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
    }
    if(!visible)continue;
    const radius=event.mag?Math.max(3,event.mag):4;
    ctx.fillStyle=color;ctx.strokeStyle='#071320';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.stroke();ctx.fill();
    if(selected){
      ctx.strokeStyle=color;ctx.beginPath();ctx.arc(x,y,radius+6,0,Math.PI*2);ctx.stroke();
    }
    hits.push({x,y,event});
  }
  return hits;
}
