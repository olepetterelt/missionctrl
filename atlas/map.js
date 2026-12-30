import { $, el, stats, button, setQuery } from '../labs/common.js';
import { canvasContext, disk } from '../labs/geometry.js';
import { project, surface } from '../sphere.js';
import { sites, distance, unproject, radii } from './sites.js';

const params=new URLSearchParams(location.search);
let body,site,camera,texture,grid=false,markers=true,drag,hit=[],drawing=0;
let traverse,sol=0,points=[],timer,version=0;
const globe=$('globe'),route=$('route'),surfaces=new Map(),tracks=new Map();
const coordinates=(lat,lon)=>Math.abs(lat).toFixed(3)+'°'+(lat<0?'S':'N')+' · '+Math.abs(lon).toFixed(3)+'°'+(lon<0?'W':'E');
const km=n=>n.toLocaleString('en-US',{maximumFractionDigits:n<50?2:1})+' km';
function link(label,href){
  const a=el('a',label,'action');a.href=href;return a;
}
async function loadBody(id) {
  if(surfaces.has(id))return surfaces.get(id);
  const img=new Image();
  img.src='/assets/textures/'+id+'.jpg';
  await img.decode();
  const c=el('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
  const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
  const data=ctx.getImageData(0,0,c.width,c.height);
  surfaces.set(id,data);return data;
}
const raster=el('canvas');
function draw(){
  drawing=0;
  const {ctx,w}=canvasContext(globe),r=.46*w;
  hit=[];
  if(!camera||!w)return;
  if(texture) {
    raster.width=raster.height=Math.min(drag?240:720,Math.round(w*devicePixelRatio));
    const frame=surface(raster.width,camera,camera,texture,texture,{grid});
    raster.getContext('2d').putImageData(frame,0,0);
    ctx.drawImage(raster,w/2-r,w/2-r,2*r,2*r);
  }else disk(ctx,w/2,w/2,r,'#152233');
  if(markers) {
    // Draw the selected site last, including when sites are close together.
    for(const target of [...sites[body].filter(s=>s!==site),site]){
      const {x,y,visible}=project({lat:target[3],lon:target[4]},camera);
      if(!visible)continue;
      const xx=w/2+x*r,yy=w/2+y*r;
      hit.push({xx,yy,target});
      const active=target===site;
      disk(ctx,xx,yy,active?8:5,'#071526');
      disk(ctx,xx,yy,active?5:3,active?'#ffca77':'#87deff');
      if(active){
        const name=target[1];
        ctx.font='bold 13px system-ui';
        const size=ctx.measureText(name).width+14;
        const left=Math.max(2,Math.min(w-size-2,xx-size/2)),top=yy>50?yy-37:yy+13;
        ctx.fillStyle='#081420e8';ctx.fillRect(left,top,size,24);
        ctx.fillStyle='#ffdaa2';ctx.fillText(name,left+7,top+17);
      }
    }
  }
  $('globe-output').textContent='Center · '+coordinates(camera.lat,camera.lon)+(texture?'':' · Terrain unavailable');
}
function schedule(){
  if(!drawing)drawing=requestAnimationFrame(draw);
}
function recenter(){
  camera={lat:site[3],lon:site[4]};schedule();
}
function rotate(lat,lon){
  camera.lat=Math.max(-90,Math.min(90,lat));
  camera.lon=((lon+180)%360+360)%360-180;
  schedule();
}
function measure(lat,lon,text){
  $('measurement').textContent=km(distance(body,site[3],site[4],lat,lon))+' to '+text;
}
function compare(){
  const choice=sites[body].find(s=>s[0]===$('other').value);
  if(choice)measure(choice[3],choice[4],choice[1]);
}
$('other').onchange=compare;
globe.onpointerdown=e=>{
  if(e.button!==0||drag)return;
  globe.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,...camera};
};
globe.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<5)return;
  drag.moved=true;
  const ratio=150/globe.clientWidth;
  rotate(drag.lat+dy*ratio,drag.lon-dx*ratio);
};
globe.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return;
  const tap=!drag.moved;
  drag=null;schedule();
  if(!tap)return;
  const {left,top,width}=globe.getBoundingClientRect(),x=e.clientX-left,y=e.clientY-top;
  const nearest=hit.map(h=>({...h,d:Math.hypot(h.xx-x,h.yy-y)})).sort((a,b)=>a.d-b.d)[0];
  if(nearest?.d<=11)return choose(body,nearest.target);
  const p=unproject((x/width-.5)/.46,(y/width-.5)/.46,camera);
  if(p) {
    $('other').value='';
    measure(p.lat,p.lon,coordinates(p.lat,p.lon));
  }
};
globe.onlostpointercapture=e=>{if(e.pointerId===drag?.id){drag=null;schedule();}};
globe.onkeydown=e=>{
  const step=e.shiftKey?25:5;
  const delta={ArrowRight:[0,step],ArrowLeft:[0,-step],ArrowUp:[step,0],ArrowDown:[-step,0]}[e.key];
  if(delta){e.preventDefault();rotate(camera.lat+delta[0],camera.lon+delta[1]);}
  if(e.key==='Home')recenter();
};
$('center').onclick=recenter;
$('grid').onclick=()=>{$('grid').setAttribute('aria-pressed',grid=!grid);schedule();};
$('markers').onclick=()=>{$('markers').setAttribute('aria-pressed',markers=!markers);schedule();};
for(const id of ['moon','mars'])$(id).onclick=()=>choose(id,sites[id][0]);

function choose(id,record,day=null){
  const token=++version;
  stop();
  if(body!==id) {
    texture=null;
    loadBody(id).then(data=>{if(body===id){texture=data;schedule();}}).catch(schedule);
  }
  body=id;site=record;traverse=null;
  const [key,name,region,lat,lon,date,text]=site;
  const rover=['curiosity','perseverance'].includes(key);
  for(const k of ['moon','mars'])$(k).setAttribute('aria-pressed',body===k);
  $('group').textContent=body==='moon'?'Apollo landings & Artemis region':'Mars landing sites';
  $('sites').replaceChildren(...sites[body].map(target=>{
    const b=button(target[1],()=>choose(body,target));b.setAttribute('aria-pressed',site===target);return b;
  }));
  $('landed').textContent=name+' · '+date;
  $('region').textContent=region;
  $('story').textContent=text;
  const [north,east]=coordinates(lat,lon).split(' · ');
  stats($('position'),[['Latitude',north],['Longitude',key==='south'?'All meridians':east]]);
  $('related').replaceChildren(...(body==='moon'?[link('Artemis IV','/artemis/?flight=IV'),link('Moon Planner','/moon-planner/')]:
    rover?[link('Follow the traverse ↓','#traverse'),link('Rover photos','/mars-rovers/?rover='+key)]:[link('Mars Weather','/mars/'),link('Mars Rovers','/mars-rovers/')]));
  $('other').replaceChildren(...sites[body].filter(r=>r!==record).map(r=>new Option(r[1]+' · '+r[2],r[0])));
  compare();recenter();
  $('traverse').hidden=!rover;
  setQuery({body,site:key,sol:rover?day:null});
  if(rover)showTrack(key,name,token,day);
}

async function showTrack(key,name,token,day){
  $('route-title').textContent=name+' traverse';
  $('coverage').textContent='Loading…';
  $('traverse-state').textContent='';
  $('sample').replaceChildren();$('sol-links').replaceChildren();
  $('kernel').hidden=true;
  for(const k of ['day','start','end','play'])$(k).disabled=true;
  canvasContext(route);
  try{
    if(!tracks.has(key)) {
      const res=await fetch('/atlas/'+key+'.json');
      if(!res.ok)throw Error();
      tracks.set(key,await res.json());
    }
    if(token!==version)return;
    traverse=tracks.get(key);
    const last=traverse.rows.length-1;
    $('coverage').textContent='Through '+traverse.through.slice(0,10)+' · sol '+last;
    $('kernel').href=traverse.source;$('kernel').hidden=false;
    $('day').max=last;
    for(const k of ['day','start','end','play'])$(k).disabled=false;
    const requested=day==null?last:Number(day);
    const valid=Number.isInteger(requested)&&requested>=0&&requested<=last;
    setDay(valid?requested:last);
    if(location.hash==='#traverse')$('traverse').scrollIntoView({block:'start'});
    if(!valid)$('traverse-state').textContent='No position for that sol. Showing the last available fix.';
  }catch{
    if(token===version)$('coverage').textContent='Track unavailable';
  }
}
function drawRoute(){
  if(!traverse)return;
  const {w,h,ctx}=canvasContext(route);
  if(w<60||h<75)return;
  const unit=radii.mars*Math.PI/180;
  const xScale=unit*Math.cos(site[3]*Math.PI/180);
  const raw=traverse.rows.map(([lat,lon])=>[(lon-site[4])*xScale,(site[3]-lat)*unit]);
  const xs=raw.map(r=>r[0]),ys=raw.map(r=>r[1]);
  const minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys);
  const k=Math.min((w-54)/(maxx-minx),(h-68)/(maxy-miny));
  const mx=w/2-(maxx+minx)*k/2,my=h/2-(maxy+miny)*k/2;
  points=raw.map(([x,y])=>[mx+x*k,my+y*k]);
  const scale=k<12?5:1;
  ctx.strokeStyle='#172637';ctx.lineWidth=1;ctx.beginPath();
  for(let x=(mx%(k*scale));x<w;x+=k*scale){ctx.moveTo(x,0);ctx.lineTo(x,h);}
  for(let y=(my%(k*scale));y<h;y+=k*scale){ctx.moveTo(0,y);ctx.lineTo(w,y);}
  ctx.stroke();
  ctx.font='12px monospace';ctx.fillStyle='#b6cadc';
  ctx.fillText('↑ N',12,19);ctx.fillText(scale+' km',16,h-16);ctx.fillRect(16,h-10,k*scale,2);
  for(const [limit,color,line] of [[points.length-1,'#455367',2],[sol,'#76c3ff',2.5]]) {
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=line;ctx.lineJoin='round';
    ctx.moveTo(...points[0]);
    for(let i=1;i<=limit;i++)ctx.lineTo(...points[i]);
    ctx.stroke();
  }
  disk(ctx,...points[0],4,'#fff');
  ctx.fillText('Landing',Math.min(w-58,points[0][0]-13),points[0][1]-11);
  disk(ctx,...points[sol],11,'#ffc47840');disk(ctx,...points[sol],5,'#ffc478');
}
function setDay(n,save=true){
  sol=n;
  $('traverse-state').textContent='Sol '+sol+' · '+site[1];
  $('day').value=sol;
  $('day').setAttribute('aria-valuetext','Sol '+sol);
  const [lat,lon]=traverse.rows[sol];
  stats($('sample'),[['Estimated position',coordinates(lat,lon)],['Displacement',km(distance('mars',lat,lon,site[3],site[4]))]]);
  const links=[link('Sol '+sol+' photos','/mars-rovers/?rover='+site[0]+'&sol='+sol)];
  if(site[0]==='curiosity')links.push(link('Check weather','/mars/?sol='+sol));
  $('sol-links').replaceChildren(...links);
  if(save)setQuery({sol});
  drawRoute();
}
function stop(){
  if(timer)setQuery({sol});
  clearInterval(timer);timer=null;
  $('play').textContent='Play route';
}
$('play').onclick=()=>{
  if(timer)return stop();
  const last=traverse.rows.length-1;
  if(sol===last)setDay(0);
  $('play').textContent='Pause';
  timer=setInterval(()=>{
    setDay(Math.min(last,sol+Math.ceil(last/220)),false);
    if(sol===last)stop();
  },120);
};
$('day').oninput=()=>{stop();setDay(+$('day').value);};
$('start').onclick=()=>{stop();setDay(0);};
$('end').onclick=()=>{stop();setDay(traverse.rows.length-1);};
route.onclick=e=>{
  if(!traverse)return;
  stop();
  const d=([x,y])=>Math.hypot(e.offsetX-x,e.offsetY-y);
  setDay(points.reduce((near,p,i)=>d(p)<d(points[near])?i:near,0));
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
new ResizeObserver(schedule).observe(globe);
new ResizeObserver(drawRoute).observe(route);
const initial=params.get('body')==='mars'?'mars':'moon';
choose(initial,sites[initial].find(r=>r[0]===params.get('site'))||sites[initial][0],params.get('sol'));
