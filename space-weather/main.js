import { $, button, el } from '../labs/common.js';
import { currentScales, download, hazards, hour, minute, recent, stamp } from './data.js';
import { rangeFor, describe, bulletins } from './series.js';
import { plots } from './plots.js';

const data={},failures=new Set(),checks={};
const severity=['None','Minor','Moderate','Strong','Severe','Extreme'];
const colors=['#7bd9bf','#f6d277','#ffb46c','#ff917b','#ff8398','#eaa6fc'];
const impacts={
  G:'Geomagnetic activity can extend auroras toward lower latitudes. Stronger storms can affect satellite drag, GPS accuracy and power grids.',
  R:'X-rays from a flare can disrupt high-frequency radio reception on Earth’s sunlit side. The highest levels can affect navigation signals.',
  S:'High-energy solar particles can disrupt spacecraft electronics and polar radio links. Intense events increase radiation exposure for astronauts.'
};
let selected='G',mode='future',picked,checking=false;
const chart=plots();
const cards={};
for(const [id,name] of Object.entries(hazards)){
  const control=button('',()=>{selected=id;renderScale();});
  const value=el('strong'),meter=el('div',null,'meter'),past=el('small');
  control.append(el('span',name),value,meter,past);
  cards[id]={control,value,meter,past};
  $('scale-cards').append(control);
}
function renderScale(){
  const current=data.scales?.[0],prior=data.scales?.[-1];
  const stale=failures.has('scales')||!recent(current?.time,Date.now(),30*minute);
  $('scale-status').classList.toggle('old',stale);
  $('scale-status').textContent=current?(stale?'Last known · ':'Reported · ')+stamp(current.time):'Current scales unavailable';
  for(const [id,{control,value,meter,past}] of Object.entries(cards)){
    const n=current?.[id],old=prior?.[id];
    control.setAttribute('aria-pressed',selected===id);
    control.style.setProperty('--tone',colors[n]||'#99aabe');
    value.replaceChildren(id+(n??'–'),el('span',severity[n]||'Unavailable'));
    meter.replaceChildren(...[1,2,3,4,5].map(i=>el('i',null,n>=i?'on':'')));
    past.textContent=old!=null?'Previous 24 h peak · '+id+old:'Previous peak unavailable';
  }
  $('effects').textContent=impacts[selected];
  const pct=v=>v==null?'—':v+'%';
  $('outlook').replaceChildren(...[1,2,3].map(i=>{
    const row=el('tr'),v=data.scales?.[i];
    for(const text of [v?stamp(v.time).slice(0,10):'—',v?.G!=null?'G'+v.G:'—',pct(v?.minor),pct(v?.major),pct(v?.radiation)])row.append(el('td',text));
    return row;
  }));
}
function renderKp(){
  const now=Date.now();
  const {start,end}=rangeFor(mode,now);
  const rows=(data.forecast||[]).filter(r=>r.time>=start&&r.time<end);
  const strongest=rows.filter(r=>mode==='past'||r.kind==='predicted'&&r.time+3*hour>now)
    .sort((a,b)=>b.kp-a.kp)[0];
  const grid=$('kp-history');
  const focus=document.activeElement?.dataset?.time;
  const header=el('div',null,'day');
  for(const s of ['UTC','00','03','06','09','12','15','18','21'])header.append(el('small',s));
  grid.replaceChildren(header);
  const inspect=row=>{
    picked=row.time;
    $('kp-details').textContent=describe(row);
    for(const node of grid.querySelectorAll('button'))node.setAttribute('aria-pressed',Number(node.dataset.time)===picked);
  };
  for(let day=start;day<end;day+=24*hour){
    const line=el('div',null,'day');
    line.append(el('small',new Date(day).toLocaleDateString('en-GB',{timeZone:'UTC',month:'short',day:'numeric'})));
    for(let i=0;i<8;i++){
      const row=rows.find(r=>r.time===day+i*3*hour);
      if(!row){line.append(el('span','—','gap'));continue;}
      const node=button(row.kp.toFixed(1),()=>inspect(row));
      node.className=row.kind+(row.kp>=5?' storm':'');
      node.dataset.time=row.time;
      node.style.setProperty('--amount',(12+row.kp*5)+'%');
      node.title=describe(row);
      node.setAttribute('aria-label',node.title);
      line.append(node);
    }
    grid.append(line);
  }
  if(focus)grid.querySelector('[data-time="'+focus+'"]')?.focus({preventScroll:true});
  const current=rows.find(r=>r.time===picked)||rows.find(r=>r.time<=now&&r.time+3*hour>now)||strongest||rows[0];
  if(current)inspect(current);else $('kp-details').textContent='No three-hour intervals available';
  $('peak').textContent=strongest?(mode==='past'?'Period peak':'Forecast peak')+' · Kp '+strongest.kp.toFixed(2)+' · '+stamp(strongest.time):'';
  const old=failures.has('forecast');
  $('forecast-status').classList.toggle('old',old);
  $('forecast-status').textContent=(checks.forecast?(old?'Last retrieved ':'Checked ')+stamp(checks.forecast)+' · ':'')+'Select a three-hour block. Blank cells indicate missing data. The planetary Kp index ranges from 0 to 9.';
}
for(const node of $('period').children)node.onclick=()=>{
  mode=node.dataset.mode;picked=null;
  for(const other of $('period').children)other.setAttribute('aria-pressed',node===other);
  renderKp();
};
function renderReports(){
  const query=$('query').value.trim().toLowerCase(),type=$('report-type').value.toLowerCase();
  const rows=(data.alerts||[]).filter(r=>(!type||r.type===type)&&r.text.toLowerCase().includes(query));
  const open=new Set([...$('reports').querySelectorAll('details[open]')].map(node=>node.dataset.report));
  $('reports').replaceChildren(...rows.map(({title,time,text})=>{
    const details=el('details'),head=el('summary');
    details.dataset.report=time+title;
    details.open=open.has(details.dataset.report);
    head.append(el('time',stamp(time)),title);
    details.append(head,el('pre',text));return details;
  }));
  const old=failures.has('alerts');
  $('alert-status').classList.toggle('old',old);
  $('alert-status').textContent=data.alerts?rows.length+' of '+data.alerts.length+' reports · '+(old?'Last retrieved ':'Checked ')+stamp(checks.alerts)+'. Past notices can expire or be superseded.':'NOAA bulletin archive unavailable.';
}
$('query').oninput=$('report-type').onchange=renderReports;
$('range').onchange=()=>chart(data,Date.now());
async function refresh(){
  if(checking||document.hidden)return;
  checking=true;
  $('refresh').disabled=true;$('refresh').textContent='Updating…';
  const load=async key=>{
    try{
      const result=key==='scales'?await currentScales():await download(key);
      if(key!=='scales'&&key!=='alerts'&&!result.length)throw Error();
      data[key]=key==='alerts'?bulletins(result,Date.now()):result;
      checks[key]=Date.now();failures.delete(key);
    }catch{failures.add(key);}
    if(key==='scales')renderScale();
    if(key==='forecast')renderKp();
    if(key==='alerts')renderReports();
  };
  try{
    await Promise.all(['plasma','field','scales','forecast','alerts'].map(load));
    const missing=['plasma','field'].filter(k=>failures.has(k));
    $('wind-status').classList.toggle('old',missing.length>0);
    $('wind-status').textContent=missing.length?'Refresh failed for '+missing.join(' and ')+'. Showing available samples and gaps.':'Checked '+stamp(Date.now())+' · Times below the values identify each instrument’s samples. CSV uses raw measurement times.';
    chart(data,Date.now());
  }finally{checking=false;$('refresh').disabled=false;$('refresh').textContent='Refresh';}
}
$('refresh').onclick=refresh;
setInterval(refresh,300000);
document.addEventListener('visibilitychange',refresh);
refresh();
