import {$,stats,utc} from '../labs/common.js';
import {sample,readings,missions} from '../artemis-replay/track.js';
import {plot} from '../artemis-replay/plot.js';
export async function open(){
  const response=await fetch('/artemis-replay/ii.json',{signal:AbortSignal.timeout(16000)});
  if(!response.ok)throw Error();
  const {start,rows}=await response.json();
  const end=rows.at(-1)[0],slider=$('minute'),canvas=$('track'),chart=$('plot');
  const flyby=missions.II.events.find(([key])=>key==='flyby')[1];
  slider.max=end;
  slider.value=flyby;
  $('history').hidden=false;
  let paint,timer;
  const km=n=>Math.round(n).toLocaleString('en-US')+' km';
  function draw(){
    const minute=+slider.value;
    const r=sample(rows,minute);
    const {earth,moon,altitude,delay}=readings(r);
    $('epoch').textContent='Artemis II · '+utc(Date.parse(start)+minute*60000);
    stats($('numbers'),[['Earth range',km(earth)],['Moon range',km(moon)],['Lunar altitude',km(altitude)],['Light time',delay.toFixed(3)+' s']]);
    paint?.(r);
  }
  function resize(){
    if(canvas.clientWidth<=80||canvas.clientHeight<=150||!chart.clientWidth)return;
    paint=plot(canvas,chart,rows,{start:0,end},resize);
    draw();
  }
  new ResizeObserver(resize).observe(canvas);
  function pause(){
    clearInterval(timer);
    timer=null;
    $('replay').textContent='Play';
  }
  $('flyby').onclick=()=>{pause();slider.value=flyby;draw();};
  slider.oninput=()=>{pause();draw();};
  $('replay').onclick=()=>{
    if(timer)return pause();
    if(+slider.value===end)slider.value=0;
    const at=performance.now(),offset=+slider.value;
    $('replay').textContent='Pause';
    timer=setInterval(()=>{
      slider.value=offset+Math.round((performance.now()-at)*.18);
      draw();
      if(+slider.value>=end)pause();
    },80);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  resize();
}
