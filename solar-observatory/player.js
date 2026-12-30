import {channels,manifest,nearest,stamp} from './data.js';

export function player(root,initial,keys,onFrame=()=>{}) {
  root.innerHTML=`
    <div class="sun-bar"><select aria-label="Image channel"></select>
      <button type="button" data-action="compare" aria-pressed="false">Compare</button>
      <button type="button" data-action="expand">Expand</button></div>
    <div class="sun-images"></div>
    <div class="sun-meta"><span role="status">Loading images…</span><a target="_blank" rel="noopener" hidden>Original ↗</a></div>
    <div class="sun-controls">
      <button type="button" data-action="play">Play</button>
      <select aria-label="Replay interval"><option value="1">1 h</option><option value="6" selected>6 h</option><option value="24">24 h</option></select>
      <input type="range" min="0" value="0" aria-label="Image time" disabled>
      <button type="button" data-action="latest">Latest</button>
    </div>
    <p class="sun-note"></p>`;
  const $=s=>root.querySelector(s);
  const channel=$('select'), range=$('input'), interval=$('.sun-controls select');
  const stage=$('.sun-images'), status=$('[role=status]'),original=$('a');
  const play=$('[data-action=play]'), compare=$('[data-action=compare]');
  const expand=$('[data-action=expand]');
  for(const key of keys) channel.add(new Option(channels[key][0],key));
  channel.value=keys.includes(initial)?initial:keys[0];
  let frames=[],sequence=0,timer,delay,playing=false,compareOn=false,live=true,displayed;
  function stop(){
    clearTimeout(timer);
    playing=false;
    play.textContent='Play';
  }
  function image(frame) {
    const img=new Image();
    img.alt=channels[frame.key][0]+' · '+stamp(frame.time);
    img.src=frame.url;
    return img.decode().then(()=>{
      const cell=document.createElement('figure');
      const caption=document.createElement('figcaption');
      caption.textContent=img.alt;
      cell.append(img,caption);
      return cell;
    });
  }
  function schedule() {
    if(!playing)return;
    if(+range.value>=frames.length-1){stop();return;}
    const span=+interval.value*3600000;
    // Keep a long playback to about 24 frames. Manual scrubbing always uses full resolution.
    const stride=Math.max(1,Math.ceil(frames.filter(f=>f.time>=frames.at(-1).time-span).length/24));
    timer=setTimeout(()=>show(Math.min(+range.value+stride,frames.length-1)),470);
  }
  async function show(index) {
    clearTimeout(delay);
    const token=++sequence;
    const frame=frames[index];
    if(!frame)return;
    range.value=index;
    range.setAttribute('aria-valuetext',stamp(frame.time));
    const other=frame.key==='304'?'195':'304';
    status.textContent='Loading · '+stamp(frame.time);
    try {
      const pair=compareOn?await manifest(other).catch(()=>[]):[];
      if(token!==sequence)return;
      const alt=nearest(pair,frame.time);
      const matched=alt && Math.abs(frame.time-alt.time)<=300000;
      const [main,second]=await Promise.all([image(frame),matched?image(alt).catch(()=>null):null]);
      if(token!==sequence)return;
      stage.replaceChildren(main);
      if(second)stage.append(second);
      stage.classList.toggle('split',!!second);
      displayed=frame;
      original.href=frame.url;original.hidden=false;
      const label=['north','south'].includes(frame.key)?'Forecast run':frame.begin===frame.end?'Image':'Composite midpoint';
      status.textContent=label+' · '+stamp(frame.time)+(compareOn && !second?' · No matching image':'');
      onFrame(frame);
    }catch{
      if(token!==sequence)return;
      stage.replaceChildren();
      original.hidden=true;
      status.textContent='Image unavailable · '+stamp(frame.time);
    }
    schedule();
  }
  async function load(time) {
    stop();
    clearTimeout(delay);
    const token=++sequence,key=channel.value;
    play.disabled=range.disabled=true;
    compare.hidden=!['171','195','304'].includes(key);
    if(compare.hidden)compareOn=false;
    compare.setAttribute('aria-pressed',String(compareOn));
    $('.sun-note').textContent=channels[key][1];
    if(displayed?.key!==key) {
      stage.replaceChildren();original.hidden=true;status.textContent='Loading frames…';
    }
    try{
      const list=await manifest(key);
      if(token!==sequence)return;
      frames=list;
      range.max=frames.length-1;
      play.disabled=range.disabled=frames.length<2;
      live=!time;
      const frame=time?nearest(frames,time):frames.at(-1);
      await show(frames.indexOf(frame));
    }catch{
      if(token!==sequence)return;
      status.textContent=stage.childElementCount?'Last image · '+stamp(displayed.time)+' · Refresh failed':'NOAA images unavailable · Use Latest to retry';
      frames=[];
    }
  }
  function seek(time) {
    stop();live=false;
    if(!frames.length)return load(time);
    return show(frames.indexOf(nearest(frames,time)));
  }
  range.oninput=()=>{
    stop();live=false;
    sequence++;
    clearTimeout(delay);
    delay=setTimeout(()=>show(+range.value),110);
  };
  channel.onchange=()=>load(live?undefined:displayed?.time);
  $('[data-action=latest]').onclick=()=>load();
  play.onclick=()=>{
    if(playing){stop();return;}
    live=false;playing=true;play.textContent='Pause';
    const start=frames.at(-1).time-(+interval.value*3600000);
    const index=+range.value;
    show(index===frames.length-1 || frames[index].time<start ? frames.findIndex(f=>f.time>=start):index);
  };
  interval.onchange=stop;
  compare.onclick=()=>{
    stop();compareOn=!compareOn;
    compare.setAttribute('aria-pressed',String(compareOn));
    show(+range.value);
  };
  expand.onclick=()=>{
    const expanded=root.classList.toggle('expanded');
    expand.textContent=expanded?'Close':'Expand';
    document.body.classList.toggle('viewing-sun',expanded);
    expand.focus();
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && root.classList.contains('expanded'))expand.click();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stop();
    else if(live)load();
  });
  setInterval(()=>{if(live && !document.hidden)load();},300000);
  load();
  return {seek,solarPeak(time){
    if(!compare.hidden)return seek(time);
    channel.value='195';
    return load(time);
  }};
}
