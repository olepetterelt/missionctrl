import { $, table, stats, setQuery } from './common.js';

const canvas = $('plot'), ctx = canvas.getContext('2d');
const rows = await table('climate', $('source'));
if (rows.length) init();

function init() {
  const last = rows.at(-1)[0];
  let pressure = false, selected, series, start, end;
  const index = sol => series.findIndex(r => r[0] === sol);
  function windowFor(sol) {
    const length = Number($('period').value);
    end = Math.min(last, Math.max(sol + Math.floor(length/2), rows[0][0]+length-1));
    start = Math.max(rows[0][0], end-length+1);
    if (length === 5000) start=rows[0][0];
    series = rows.filter(r => r[0]>=start && r[0]<=end);
    $('cursor').max = series.length - 1;
    $('range').textContent = series.length.toLocaleString()+' reports · sols '+start+'–'+end+' · latest published '+rows.at(-1)[1];
  }
  function inspect(i) {
    selected = series[i];
    const [sol,date,low,high,pa,,,ls] = selected;
    $('report').textContent = 'Sol '+sol+' · '+date;
    $('sol').value = sol;
    $('cursor').value = i;
    $('cursor').setAttribute('aria-valuetext','Sol '+sol);
    const temp = n => n == null ? '—' : n+' °C';
    stats($('readings'), [
      ['High',temp(high)],['Low',temp(low)],['Daily swing',temp(low==null||high==null?null:high-low)],
      ['Pressure',pa==null?'—':pa+' Pa'],['Solar longitude',ls==null?'—':ls+'°'],
      ['North season',ls==null?'—':['Spring','Summer','Autumn','Winter'][Math.floor(ls/90)%4]]
    ]);
    $('track').href='/atlas/?body=mars&site=curiosity&sol='+sol+'#traverse';
    $('photos').href = '/mars-rovers/?rover=curiosity&sol='+sol;
    $('photos').textContent = 'Sol '+sol+' photos →';
    draw();
  }
  function jump(target) {
    const sol = rows.some(r=>r[0]===target) ? target : last;
    $('missing').hidden = target===sol;
    $('missing').textContent = 'No report for sol '+target+'. Showing the latest available measurements.';
    windowFor(sol);
    inspect(index(sol));
    setQuery({sol:sol===last?null:sol});
  }
  function draw() {
    if (!selected) return;
    const w = canvas.clientWidth, h = canvas.clientHeight, d = devicePixelRatio;
    canvas.width = w*d;
    canvas.height = h*d;
    ctx.scale(d,d);
    const fields = pressure ? [[4,'#7ce1c9']] : [[3,'#ffb785'],[2,'#7dbdff']];
    $('legend').textContent = pressure ? 'Pressure · Pa' : 'High (orange) / low (blue) · °C';
    const values = series.flatMap(r=>fields.map(([i])=>r[i])).filter(Number.isFinite);
    const lo = Math.floor(Math.min(...values)/10)*10-5;
    const hi = Math.ceil(Math.max(...values)/10)*10+5;
    ctx.font='11px monospace';
    ctx.fillStyle='#a6b4c7';
    if (!values.length) { ctx.fillText('No measurements',10,50); return; }
    canvas.setAttribute('aria-label', $('legend').textContent+' from sol '+start+' to '+end);
    const x = sol=>46+(w-60)*(sol-start)/(end-start);
    const y = val=>14+(h-44)*(hi-val)/(hi-lo);
    for (let i=0;i<=4;i++) {
      const v=lo+(hi-lo)*i/4;
      ctx.fillText(String(Math.round(v)),6,y(v)+4);
      ctx.fillStyle='#263343';ctx.fillRect(46,y(v),w-60,1);ctx.fillStyle='#a6b4c7';
      const sol=Math.round(start+(end-start)*i/4);
      if (w>370||!(i%2)) ctx.fillText(String(sol),x(sol)-13,h-7);
    }
    ctx.fillRect(x(selected[0]),10,1,h-36);
    for (const [col,color] of fields) {
      ctx.strokeStyle=ctx.fillStyle=color;
      ctx.lineWidth=series.length>500?1:1.7;
      ctx.beginPath();
      let previous;
      for (const row of series) {
        if (row[col]==null) continue;
        const a=x(row[0]), b=y(row[col]);
        if (previous===row[0]-1) ctx.lineTo(a,b);
        else ctx.moveTo(a,b);
        if (series.length<=35 || previous!==row[0]-1) ctx.fillRect(a-1.5,b-1.5,3,3);
        previous=row[0];
      }
      ctx.stroke();
      if (selected[col]!=null) {
        ctx.beginPath();ctx.arc(x(selected[0]),y(selected[col]),4,0,Math.PI*2);ctx.fill();
      }
    }
  }
  $('lookup').onsubmit = e=>{e.preventDefault();jump(Number($('sol').value));};
  $('recent').onclick = ()=>jump(last);
  $('period').onchange = ()=>jump(selected[0]);
  for (const id of ['temperature','pressure']) $(id).onclick=()=>{
    pressure=id==='pressure';
    $('temperature').setAttribute('aria-pressed',!pressure);
    $('pressure').setAttribute('aria-pressed',pressure);
    draw();
  };
  function choose(i) {
    $('missing').hidden=true;
    inspect(i);
    setQuery({sol:selected[0]});
  }
  $('cursor').oninput=()=>choose(+$('cursor').value);
  canvas.onclick=e=>{
    const target=start+(end-start)*(e.offsetX-46)/(canvas.clientWidth-60);
    choose(series.reduce((best,r,i)=>Math.abs(r[0]-target)<Math.abs(series[best][0]-target)?i:best,0));
  };
  new ResizeObserver(draw).observe(canvas);
  jump(Number(new URLSearchParams(location.search).get('sol')??last));
}
