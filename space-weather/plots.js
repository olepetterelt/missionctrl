import { $, el } from '../labs/common.js';
import {hour,minute,stamp} from './data.js';
import {metrics,history,nearestSample,csv} from './series.js';

export function plots(){
  let start,end,series,inspection;
  const scrub=$('scrub');
  const nodes=metrics.map(([id,label,units,color])=>{
    const row=el('article'),text=el('div'),value=el('strong'),range=el('small');
    value.style.color=color;
    text.append(el('small',label),value,range);
    const canvas=el('canvas');
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',label+' over time in '+units);
    canvas.onpointerdown=e=>{
      if(!series)return;
      canvas.setPointerCapture(e.pointerId);
      inspect(e);
    };
    canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))inspect(e);};
    function inspect(e){
      const rect=canvas.getBoundingClientRect();
      const f=Math.min(1,Math.max(0,(e.clientX-rect.left)/rect.width));
      scrub.value=Math.round(f*Number(scrub.max));scrub.oninput();
    }
    row.append(text,canvas);$('plots').append(row);
    return {canvas,value,range};
  });
  function draw(){
    if(!series)return;
    const t=inspection??end;
    const timeLabel=stamp(t);
    $('sample').textContent=inspection===undefined?'Latest readings':'Inspecting · '+timeLabel;
    scrub.setAttribute('aria-valuetext',timeLabel);
    $('range-label').textContent=stamp(start).slice(5,16)+' – '+stamp(end).slice(5);
    for(const [i,{points,min,max,digits,units,id,color,label}] of series.entries()){
      const node=nodes[i],c=node.canvas;
      const w=c.clientWidth,h=c.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
      c.width=w*dpr;c.height=h*dpr;
      const ctx=c.getContext('2d');ctx.scale(dpr,dpr);
      const latest=points.at(-1);
      const point=inspection===undefined?latest:nearestSample(points,t);
      node.value.textContent=point?point.value.toFixed(digits)+' '+units:'—';
      node.range.textContent=!points.length?'No measurements':point?point.source+' · '+stamp(point.time).slice(11)+(inspection===undefined&&end-point.time>15*minute?' · old':''):'Gap at this time';
      node.range.classList.toggle('old',!!latest&&end-latest.time>15*minute);
      const x=time=>(time-start)/(end-start)*w;
      const bottom=id==='bz'?Math.min(0,min):min,top=id==='bz'?Math.max(0,max):max;
      const y=value=>top===bottom?h/2:h-12-(value-bottom)/(top-bottom)*(h-24);
      ctx.strokeStyle='#1a2b40';ctx.lineWidth=1;ctx.beginPath();
      for(let j=0;j<=6;j++){ctx.moveTo(j*w/6,0);ctx.lineTo(j*w/6,h);}
      ctx.stroke();
      if(!points.length)continue;
      if(id==='bz'){
        ctx.fillStyle='#10302980';ctx.fillRect(0,y(0),w,h-y(0));
        ctx.strokeStyle='#659987';ctx.setLineDash([4,4]);
        ctx.beginPath();ctx.moveTo(0,y(0));ctx.lineTo(w,y(0));ctx.stroke();ctx.setLineDash([]);
      }
      ctx.lineWidth=1.6;ctx.strokeStyle=color;ctx.beginPath();
      let last;
      for(const p of points){
        if(!last||p.time-last>2*minute)ctx.moveTo(x(p.time),y(p.value));
        else ctx.lineTo(x(p.time),y(p.value));
        last=p.time;
      }
      ctx.stroke();
      ctx.fillStyle='#bed0e6';ctx.font='11px monospace';
      ctx.fillText(max.toFixed(digits),3,10);ctx.fillText(min.toFixed(digits),3,h-1);
      if(inspection!==undefined){ctx.fillStyle='#fff8';ctx.fillRect(x(t),0,1,h);}
      if(point){ctx.fillStyle='#f8d69d';ctx.beginPath();ctx.arc(x(point.time),y(point.value),3.5,0,Math.PI*2);ctx.fill();}
      c.setAttribute('aria-label',label+' · minimum '+min.toFixed(digits)+' · maximum '+max.toFixed(digits)+' '+units);
    }
  }
  function reset(){inspection=undefined;scrub.value=scrub.max;draw();}
  scrub.oninput=()=>{inspection=start+Number(scrub.value)*minute;draw();};
  $('latest').onclick=reset;
  $('export').onclick=()=>{
    const link=el('a');
    link.download='missionctrl-solar-wind-'+stamp(end).slice(0,10)+'.csv';
    link.href=URL.createObjectURL(new Blob([csv(series)],{type:'text/csv'}));
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  new ResizeObserver(draw).observe($('plots'));
  return (data,now)=>{
    end=Math.floor(now/minute)*minute;
    start=end-Number($('range').value)*hour;
    series=history(data.plasma,data.field,start,end);
    scrub.max=(end-start)/minute;
    if(inspection<start||inspection>end)inspection=undefined;
    scrub.value=inspection===undefined?scrub.max:(inspection-start)/minute;
    $('export').disabled=!series.some(s=>s.points.length);
    draw();
  };
}
