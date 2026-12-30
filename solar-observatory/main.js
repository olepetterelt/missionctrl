import {player} from './player.js';
import {nearest,read,stamp,utc,xrayClass} from './data.js';

const $=s=>document.querySelector(s);
const channel=new URL(location.href).searchParams.get('channel');
const canvas=$('#xray-plot'), slider=$('#xray-index');
const day=86400000;
let samples=[],end=Date.now(),cursor=end;
const viewer=player($('.solar-view'),channel,['195','171','304','c2','north','south'],frame=>{
  cursor=frame.time;
  plot();
});
function plot(){
  if(!samples.length)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w)return;
  const scale=Math.min(2,devicePixelRatio||1);
  canvas.width=w*scale;canvas.height=h*scale;
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  const x=time=>21+(w-29)*(time-end+day)/day;
  const top=Math.max(-4,Math.ceil(Math.log10(Math.max(...samples.map(s=>s.flux)))));
  const y=exponent=>9+(h-34)*(top-Math.max(-8,exponent))/(top+8);
  ctx.font='11px monospace';
  for(let exp=-8;exp<=-4;exp++){
    ctx.fillStyle='#a3b5ce';ctx.fillText('ABCMX'[exp+8],1,y(exp)+3);
    ctx.fillStyle='#293649';ctx.fillRect(20,y(exp),w-26,1);
  }
  for(let hr=24;hr>=0;hr-=6){
    ctx.fillStyle='#a3b5ce';
    ctx.fillText(hr?'-'+hr+'h':'Now',x(end-hr*3600000)-(hr?13:18),h-3);
  }
  ctx.strokeStyle='#ffb55b';ctx.lineWidth=1.6;ctx.beginPath();
  let prev;
  for(const s of samples) {
    const method=prev && s.time-prev.time<180000?'lineTo':'moveTo';
    ctx[method](x(s.time),y(Math.log10(s.flux)));
    prev=s;
  }
  ctx.stroke();
  const point=nearest(samples,cursor);
  const valid=Math.abs(point.time-cursor)<=150000;
  ctx.fillStyle='#a7d6ff';
  ctx.fillRect(x(cursor),4,1,h-24);
  if(valid){
    ctx.beginPath();ctx.arc(x(point.time),y(Math.log10(point.flux)),4,0,2*Math.PI);ctx.fill();
  }
  slider.value=Math.round((cursor-end+day)/60000);
  const text=valid?stamp(point.time)+' · '+xrayClass(point.flux)+' · '+point.flux.toExponential(2)+' W/m²':stamp(cursor)+' · No nearby sample';
  $('#xray-sample').textContent=text;
  slider.setAttribute('aria-valuetext',text);
}
new ResizeObserver(plot).observe(canvas);
let delay;
slider.oninput=()=>{
  clearTimeout(delay);
  cursor=end-day+(+slider.value)*60000;
  plot();
  delay=setTimeout(()=>viewer.seek(cursor),160);
};
canvas.onclick=e=>{
  slider.value=Math.round(1440*(e.offsetX-21)/(canvas.clientWidth-29));
  slider.oninput();
};
async function readings(){
  try {
    const data=await read('/json/goes/primary/xrays-1-day.json');
    end=Date.now();
    samples=data.filter(row=>row.energy==='0.1-0.8nm' && Number.isFinite(row.flux) && row.flux>0)
      .map(row=>({time:utc(row.time_tag),flux:row.flux}))
      .filter(s=>s.time>=end-day && s.time<=end).sort((a,b)=>a.time-b.time);
    const last=samples.at(-1);
    if(!last)throw new Error();
    $('#current-x').textContent=end-last.time<900000?xrayClass(last.flux):'—';
    $('#current-x').title=stamp(last.time);
    $('#peak-x').textContent=xrayClass(Math.max(...samples.map(s=>s.flux)));
    slider.disabled=false;
    plot();
  }catch{
    $('#current-x').textContent='—';
    $('#xray-sample').textContent='NOAA X-ray measurements unavailable';
  }
}
async function flares(){
  const list=$('#flare-list');
  try {
    const rows=await read('/json/goes/primary/xray-flares-7-day.json');
    const peaks=rows.filter(r=>r.max_class && utc(r.max_time)<=Date.now() && utc(r.max_time)>Date.now()-day)
      .sort((a,b)=>utc(b.max_time)-utc(a.max_time));
    list.replaceChildren(...peaks.map(row=>{
      const button=document.createElement('button');
      const time=utc(row.max_time);
      const cls=document.createElement('b');
      cls.textContent=row.max_class;
      const when=document.createElement('span');
      when.textContent=stamp(time).slice(0,-4);
      button.append(cls,when,'View →');
      button.onclick=()=>{
        clearTimeout(delay);
        viewer.solarPeak(time);
        if(matchMedia('(max-width:900px)').matches)$('.solar-view').scrollIntoView({block:'center'});
      };
      return button;
    }));
    if(!peaks.length)list.textContent='No peaks reported in the past 24 hours.';
  }catch{list.textContent='Flare reports unavailable';}
}
function update(){if(!document.hidden){readings();flares();}}
update();
setInterval(update,300000);
document.addEventListener('visibilitychange',update);
