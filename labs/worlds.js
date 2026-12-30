import { $, el, button, stats, table, setQuery } from './common.js';
import { occultation, canvasContext, disk } from './geometry.js';

// Snapshot columns follow functions/science.js planets().
const rows=await table('planets',$('source'));
const byName=new Map(rows.map(r=>[r[0],r]));
const params=new URLSearchParams(location.search);
const earth=['Earth','Sun',1,1,'Mass',365.256,1,255,1,0];
const selected=[...new Set((params.get('compare')||'').split('|').map(n=>byName.get(n)).filter(Boolean))].slice(0,4);
const fmt=(n,unit='')=>n==null?'—':n.toLocaleString('en-US',{maximumSignificantDigits:4})+unit;
const ly=r=>r[9]==null?null:r[9]*3.26156;
const mass=r=>fmt(r[3],r[4]==='Msini'?' minimum':r[4]==='M-R relationship'?' inferred':'');
const priority=['TRAPPIST-1 e','Proxima Cen b','K2-18 b','51 Peg b','WASP-39 b','Kepler-186 f'];
const webb=['TRAPPIST-1 b','TRAPPIST-1 c','TRAPPIST-1 e','K2-18 b','WASP-39 b','WASP-96 b','WASP-107 b','WASP-43 b','LHS 475 b'];
let active, members, drawable, interval=0, elapsed=0, frame=0, previous, ratio;
let matches=[],offset=0;
const length=15;

function orbits() {
  const {ctx,w,h}=canvasContext($('orbits'));
  const cx=w/2,cy=h/2;
  for(let i=1;i<=120;i++)disk(ctx,(i*57.27)%w,(i*i*3.1)%h,i%3*.35+.25,'#ffffff45');
  const glow=ctx.createRadialGradient(cx,cy,4,cx,cy,50);
  glow.addColorStop(0,'#ffb45fab');glow.addColorStop(1,'#f5963100');
  disk(ctx,cx,cy,50,glow);
  disk(ctx,cx,cy,10,'#ffdd92');
  const scale=Math.min((w-44)/2,(h-35)/1.04);
  for(const [i,r] of drawable.entries()) {
    const a=drawable.length===1?scale*.72:27+(scale-27)*i/(drawable.length-1);
    ctx.beginPath();
    ctx.ellipse(cx,cy,a,.52*a,0,0,Math.PI*2);
    ctx.strokeStyle=r===active?'#71baff':'#41556c';
    ctx.stroke();
    const angle=i*2.37+.4+(r[5]?2*Math.PI*elapsed/r[5]:0);
    const x=cx+a*Math.cos(angle),y=cy+.52*a*Math.sin(angle);
    disk(ctx,x,y,r===active?7:4,r===active?'#90d6ff':'#a0b2c6');
    if(r===active) {
      ctx.fillStyle='#daedff';ctx.font='bold 12px monospace';
      ctx.textAlign='center';ctx.fillText(r[0].split(' ').at(-1),x,y-11);
    }
  }
}
function transit() {
  if(!ratio) return;
  const {ctx,w,h}=canvasContext($('transit'));
  const pos=+$('phase').value/100, d=p=>(2*p-1)*(1.5+ratio);
  const size=Math.min(47,w/9);
  const x0=w*.205;
  disk(ctx,x0,h/2,size,'#ffd794');
  disk(ctx,x0+size*d(pos),h/2,size*ratio,'#182331');
  const x=p=>w*(.43+.54*p),y=p=>24+72*occultation(d(p),ratio)/(ratio*ratio);
  ctx.strokeStyle='#74c6ff';ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<=500;i++)ctx.lineTo(x(i/500),y(i/500));
  ctx.stroke();
  ctx.fillStyle='#fff9';ctx.fillRect(x(pos),10,1,h-32);
  disk(ctx,x(pos),y(pos),4,'#fff');
  ctx.font='11px monospace';
  ctx.fillText(fmt(100*occultation(d(pos),ratio),'%')+' blocked',x(0),h-4);
}
function animate(t) {
  if(!frame)return;
  elapsed+=Math.min(.1,(t-previous)/1000)*interval;
  previous=t;orbits();frame=requestAnimationFrame(animate);
}
function pause() {
  cancelAnimationFrame(frame);
  frame=0;
  $('motion').textContent='Play orbits';
}
$('motion').onclick=()=>{
  if(frame)return pause();
  $('motion').textContent='Pause';
  previous=performance.now();
  frame=requestAnimationFrame(animate);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
$('phase').oninput=transit;

function explore(r,jump=false,save=true) {
  pause();
  active=r;
  const [name,host,radius,m,prov,period,axis,temp,flux,,method,year,star]=r;
  $('detail').hidden=false;
  $('name').textContent=name;
  $('host').textContent=host;
  $('discovered').textContent=method+' · '+year;
  $('archive').href='https://exoplanetarchive.ipac.caltech.edu/overview/'+encodeURIComponent(name);
  const g=radius&&m?m/(radius*radius):null;
  stats($('planet-data'),[
    ['Distance',fmt(ly(r),' ly')],['Orbit',fmt(period,' d')],
    ['Radius · Earth',fmt(radius)],['Mass · Earth',mass(r)],
    ['Semi-major axis',fmt(axis,' AU')],['Flux · Earth',fmt(flux,'×')],
    ['Equilibrium',fmt(temp,' K')],[prov==='Msini'?'Min. gravity':'Est. gravity',fmt(g,' g')]
  ]);
  $('provenance').textContent=(prov==='M-R relationship'?'Mass and radius are linked by a model. ':prov==='Msini'?'The orbit gives a minimum mass. ':'')+
    (g?'Gravity uses the catalog mass divided by radius squared in Earth units. ':'')+
    (ly(r)?'Light takes about '+fmt(ly(r))+' years to reach Earth.':'');
  members=rows.filter(p=>p[1]===host).sort((a,b)=>(a[5]??Infinity)-(b[5]??Infinity));
  drawable=members.filter(p=>p[5]);
  elapsed=0;
  interval=(drawable[0]?.[5]||1)/12;
  $('motion').disabled=!drawable.length;
  $('system-label').textContent='Host star / '+members.length+' known '+(members.length===1?'planet':'planets');
  $('scale').textContent=drawable.length?'Schematic · Orbits ordered by period with illustrative sizes, spacing and phases. The shortest year takes 12 seconds on playback.'+(members.length>drawable.length?' Worlds without periods are omitted.':''):'No orbital periods available for this system.';
  $('members').replaceChildren(...members.map(p=>{
    const b=button(p[0],()=>explore(p));
    b.setAttribute('aria-pressed',p===active);return b;
  }));
  $('orbits').setAttribute('aria-label','Orbital order by period around '+host+' · '+drawable.map(p=>p[0]).join(', '));
  ratio=radius&&star?radius*6371/(star*695700):null;
  if(ratio>=1) ratio=null;
  $('experiment').hidden=!ratio;
  if(ratio) {
    $('depth').textContent=fmt(100*ratio*ratio,'% maximum dip');
    $('model').textContent='What would we see if '+name+' crossed the center of '+host+'?';
  }
  if(save)setQuery({planet:name});
  comparison();
  render();
  orbits();transit();
  if(jump) $('detail').scrollIntoView({block:'start'});
}
function comparison() {
  $('compare-panel').hidden=!selected.length;
  const has=selected.includes(active);
  $('compare').disabled=!has&&selected.length===4;
  $('compare').textContent=has?'Remove':selected.length===4?'4 selected':'Compare +';
  if(!selected.length)return;
  const list=[earth,...selected], max=Math.max(...list.map(p=>p[2]??0));
  $('sizes').replaceChildren(...list.map(r=>{
    const f=el('figure'),orb=el('div',null,'orb');
    if(r[2]) {
      orb.style.width=90*r[2]/max+'%';
      orb.style.maxWidth=110*r[2]/max+'px';f.append(orb);
    } else f.append(el('small','Radius unknown'));
    const label=el('figcaption',r[0]);
    f.append(label);
    if(r!==earth)f.append(button('Remove',()=>toggle(r)));
    return f;
  }));
  $('pairs').replaceChildren(...list.map(r=>{
    const tr=el('tr');
    const name=el('td');name.append(r===earth?'Earth':button(r[0],()=>explore(r,true)));
    tr.append(name,...[fmt(r[2]),mass(r),fmt(r[5]),fmt(ly(r)),fmt(r[8])].map(n=>el('td',n)));return tr;
  }));
}
function toggle(r) {
  if(selected.includes(r))selected.splice(selected.indexOf(r),1);
  else if(selected.length<4)selected.push(r);
  setQuery({compare:selected.map(r=>r[0]).join('|')});
  comparison();
}
$('compare').onclick=()=>toggle(active);
$('reset').onclick=()=>{selected.length=0;setQuery({compare:null});comparison();};

function render() {
  $('summary').textContent=matches.length?matches.length.toLocaleString()+' matches':'No matches · try resetting filters';
  $('previous').disabled=offset===0;
  $('next').disabled=offset+length>=matches.length;
  $('page').textContent=matches.length?(offset+1)+'–'+Math.min(offset+length,matches.length)+' of '+matches.length.toLocaleString():'';
  $('results').replaceChildren(...matches.slice(offset,offset+length).map(r=>{
    const tr=el('tr',null,r===active?'current':'');
    const name=el('td'),b=button(r[0],()=>explore(r,true));b.className='link';
    name.append(b);
    tr.append(name,...[r[11],fmt(ly(r)),fmt(r[2]),fmt(r[5]),fmt(r[8]),r[10]].map(v=>el('td',v)));return tr;
  }));
}
const norm=s=>s.toLowerCase().replace(/[\s-]/g,'');
function filter() {
  const q=norm($('search').value),bin=$('size').value,method=$('method').value,flux=$('flux').value,k=+$('sort').value;
  offset=0;
  matches=rows.filter(r=>{
    const radius=r[2];
    const category=radius==null?-1:radius<.8?0:radius<1.25?1:radius<4?2:radius<8?3:4;
    return (!q||norm(r[0]).includes(q)||norm(r[1]).includes(q))&&(!method||method===r[10])&&
      (!bin||category===+bin)&&(!flux||(flux==='hot'?r[8]>100:flux==='webb'?webb.includes(r[0]):r[8]>=.5&&r[8]<=1.5));
  });
  if(k!==11)matches.sort((a,b)=>k===0?a[0].localeCompare(b[0]):(a[k]??Infinity)-(b[k]??Infinity));
  render();
}
if(rows.length) {
  $('total').textContent=rows.length.toLocaleString()+' planets around '+new Set(rows.map(r=>r[1])).size.toLocaleString()+' hosts';
  for(const m of [...new Set(rows.map(r=>r[10]))].sort())$('method').append(new Option(m,m));
  for(const n of priority)if(byName.has(n)) $('featured').append(button(n,()=>explore(byName.get(n))));
  const controls=['search','size','method','flux','sort'];
  for(const id of controls)$(id).oninput=filter;
  $('clear').onclick=()=>{for(const id of controls)$(id).value=id==='sort'?'11':'';filter();};
  $('previous').onclick=()=>{offset=Math.max(0,offset-length);render();$('catalog').scrollIntoView();};
  $('next').onclick=()=>{offset+=length;render();$('catalog').scrollIntoView();};
  filter();
  explore(byName.get(params.get('planet'))||byName.get(priority[0])||rows[0],false,false);
  new ResizeObserver(orbits).observe($('orbits'));
  new ResizeObserver(transit).observe($('transit'));
}
