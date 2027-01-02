import {predict} from './iss-orbit.js?v=20261230-3';
import {project,sample,surface} from './sphere.js?v=3';
import {layerMenu} from './earth-layers.js?v=3';
import {plotEvents} from './earth/events.js';

const targets=new Map([[25544,'ISS'],[48274,'Tiangong'],[20580,'Hubble'],[25994,'Terra'],[27424,'Aqua'],[27386,'Envisat']]);
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const clock=t=>new Date(t).toISOString().slice(11,19)+' UTC';
const degrees=(n,labels)=>Math.abs(n).toFixed(2)+'°'+labels[Number(n<0)];

async function texture(name) {
  const img=new Image();
  img.src='/assets/earth-'+name+'.jpg';
  await img.decode();
  const c=document.createElement('canvas');
  c.width=img.naturalWidth; c.height=img.naturalHeight;
  const ctx=c.getContext('2d');
  ctx.drawImage(img,0,0);
  return ctx.getImageData(0,0,c.width,c.height);
}

export function createGlobe(panel) {
  const get=id=>panel.querySelector('#'+id);
  const canvas=get('globe'), ctx=canvas.getContext('2d');
  const raster=document.createElement('canvas');
  const craft=get('craft');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const paused=()=>document.body.classList.contains('paused');
  const camera={lon:10,lat:24,zoom:1,follow:true};
  const metrics=panel.querySelector('.flight-data');
  const values=['Latitude','Longitude','Altitude','Speed'].map(label=>{
    const group=document.createElement('div');
    const title=document.createElement('dt'), value=document.createElement('dd');
    title.textContent=label; group.append(title,value); metrics.append(group);
    return value;
  });
  for (const [id,name] of targets) craft.add(new Option(name,id));
  let textures,loading=false,active=false,drag,request,frameKey,base=0,frozen,stale;
  let rows=[], paths=new Map(), selected=25544;
  let hits=[],start;
  const layers=layerMenu(panel,latitude=>{
    if(Number.isFinite(latitude?.lat))Object.assign(camera,{lat:latitude.lat,lon:latitude.lon,follow:false});
    if (Number.isFinite(latitude))Object.assign(camera,{lat:latitude,zoom:1,follow:false});
    frameKey=null;
    schedule();
  });
  const stars=Array.from({length:470},()=>[Math.random(),Math.random(),Math.random()]);
  function compute(time) {
    base=time;
    paths.clear();
    for (const row of rows) {
      const id=Number(row.id);
      if (!targets.has(id)) continue;
      const path=predict(row,time,window.satellite,time,id,15,91);
      if (path) paths.set(id,path);
    }
    for (const option of craft.options) option.disabled=!paths.has(+option.value);
  }
  function mode(globe) {
    active=globe;
    panel.classList.toggle('show-globe',active);
    panel.setAttribute('aria-label',active?'Earth orbit tracker':'ISS ground track');
    panel.querySelector('.globe-view').hidden=!active;
    craft.hidden=!active;
    get('sphere').setAttribute('aria-pressed',String(active));
    get('flat').setAttribute('aria-pressed',String(!active));
    if(active && !loading) {
      loading=true;
      Promise.all([texture('day'),texture('night')]).then(images=>{
        textures=images;
        schedule();
      }).catch(()=>{
        get('sphere').disabled=true;
        get('sphere').title='Earth textures unavailable';
        mode(false);
      });
    }
    panel.dispatchEvent(new Event('modechange'));
    schedule();
  }
  function schedule() {
    if (active && !request && !document.hidden) request=requestAnimationFrame(draw);
  }
  function draw() {
    request=null;
    if (!active || !canvas.clientWidth || !canvas.clientHeight) return;
    const t=frozen ?? Date.now();
    if (Math.abs(t-base)>=60000) compute(t);
    const points=paths.get(selected);
    const focus=sample(points,t);
    const name=targets.get(selected);
    if (camera.follow && focus) {
      camera.lat=focus.lat*0.65;
      camera.lon=focus.lon-26;
    }
    const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(2,devicePixelRatio||1);
    const r=Math.min(w*.392,h*.428)*camera.zoom;
    const cx=w/2,cy=h/2;
    if (canvas.width!==Math.round(w*scale) || canvas.height!==Math.round(h*scale)) {
      canvas.width=Math.round(w*scale); canvas.height=Math.round(h*scale);
    }
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.fillStyle='#040b16'; ctx.fillRect(0,0,w,h);
    for (const [a,b,s] of stars) {
      ctx.fillStyle='rgba(183,218,255,'+(.12+.68*s)+')';
      ctx.fillRect(w*a,h*b,s+0.55,s+0.55);
    }
    const glow=ctx.createRadialGradient(cx,cy,r*.93,cx,cy,r*1.55);
    glow.addColorStop(0,'#3a97efe0');glow.addColorStop(.18,'#1162b555');glow.addColorStop(1,'#09305100');
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    if (textures) {
      const size=Math.min(drag?290:760,Math.ceil(2*r*scale));
      const key=[size,camera.lon,camera.lat,Math.floor(t/60000)].join('/');
      if (key!==frameKey) {
        frameKey=key;
        const jd=skyMath.jde(new Date(t)), sun=skyMath.sunPos(jd);
        const light={lon:(sun.ra-skyMath.siderealTime(jd,0))*180/Math.PI,lat:sun.dec*180/Math.PI};
        raster.width=raster.height=size;
        raster.getContext('2d').putImageData(surface(size,camera,light,...textures,layers),0,0);
      }
      ctx.drawImage(raster,cx-r,cy-r,r*2,r*2);
    }
    ctx.lineWidth=1.25;ctx.strokeStyle='#91cbffba';
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
    const screen=point=>{
      const v=project(point,camera);
      return {x:cx+v.x*r,y:cy+v.y*r,visible:v.visible};
    };
    if (focus && layers.paths) {
      for (const past of [true,false]) {
        ctx.beginPath();
        ctx.setLineDash(past?[4,5]:[]);
        ctx.lineWidth=past?1.5:2;
        ctx.shadowBlur=5;ctx.shadowColor='#0771da';
        ctx.strokeStyle=past?'#e7f3ffbe':'#60dbff';
        let pen=false;
        for (let seconds=past?-900:0;seconds<=(past?0:5400);seconds+=15) {
          const pos=sample(points,t+seconds*1000);
          if (!pos) continue;
          const v=screen(pos);
          if (v.visible) {
            if (pen)ctx.lineTo(v.x,v.y);
            else ctx.moveTo(v.x,v.y);
          }
          pen=v.visible;
        }
        ctx.stroke();
      }
      ctx.shadowBlur=0;ctx.setLineDash([]);
    }
    hits=plotEvents(ctx,screen,layers);
    // Draw the selected vehicle first so nearby labels never cover it.
    const occupied=[];
    const pin=(point,label,color,primary)=>{
      const {x,y,visible}=screen(point);
      if (!visible || x<0 || x>w || y<0 || y>h) return;
      ctx.font=(primary?'bold 12':'11')+'px monospace';
      const width=ctx.measureText(label).width+14;
      const left=x+width+14>w?x-width-11:x+11;
      if (!primary && occupied.some(([a,b])=>Math.abs(x-a)<85 && Math.abs(y-b)<24)) {
        if(label==='+90m'){
          ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
        }
        return;
      }
      occupied.push([x,y]);
      ctx.beginPath();ctx.arc(x,y,primary?5:3.5,0,Math.PI*2);
      ctx.fillStyle=color;ctx.strokeStyle='#071628';ctx.lineWidth=2;ctx.stroke();ctx.fill();
      if(primary){
        ctx.strokeStyle=color;ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.stroke();
      }
      if (!primary && label!=='+90m' && (w<475 || y<35 || y>h-46)) return;
      ctx.beginPath();ctx.roundRect(left,y-10,width,20,4);
      ctx.fillStyle='#061324ed';ctx.fill();
      ctx.fillStyle=color;ctx.fillText(label,left+7,y+4);
    };
    if (focus) {
      pin(focus,name,'#87ecff',true);
      if(layers.paths)pin(sample(points,t+5400000),'+90m','#ffcc7e',false);
    }
    if (Number.isFinite(window.SITE_LOC?.lat) && Number.isFinite(window.SITE_LOC.lon))pin(window.SITE_LOC,'Observer','#61eac9',false);
    if (layers.sites) {
      for(const [label,lat,lon] of [['Madrid',40.43,-4.25],['Canberra',-35.4,148.98],['Goldstone',35.43,-116.89]]) {
        pin({lat,lon},label,'#cfacff',false);
      }
    }
    if (layers.fleet) for(const [id,path] of paths) if(id!==selected)pin(sample(path,t),targets.get(id),'#fff0cc',false);
    get('target-name').textContent=name;
    get('orbit-id').textContent='NORAD '+selected;
    const data=focus?[degrees(focus.lat,'NS'),degrees(focus.lon,'EW'),focus.altitude.toFixed(1)+' km',focus.speed.toFixed(2)+' km/s']:[];
    values.forEach((el,i)=>el.textContent=data[i] || '—');
    const row=rows.find(row=>+row.id===selected);
    get('orbit-time').textContent=focus ? 'SGP4 estimate · '+clock(t)+' · '+(stale?'Last available ':'')+'Epoch '+row.epoch.slice(5,16).replace('T',' ')+' UTC' :
      stale===undefined?'Loading orbital data…':'No recent elements for '+name;
    get('follow').setAttribute('aria-pressed',String(camera.follow));
    get('closer').disabled=camera.zoom>=2.4;
    get('farther').disabled=camera.zoom<=.75;
  }
  function select(id) {
    if(!targets.has(id))return;
    selected=id;craft.value=String(id);
    camera.follow=true;camera.zoom=1;schedule();
  }
  function rotate(dx,dy) {
    camera.follow=false;
    camera.lon=(camera.lon+dx)%360;
    camera.lat=clamp(camera.lat+dy,-89,89);
    schedule();
  }
  function zoom(delta) {
    camera.zoom=clamp(camera.zoom+delta,.75,2.4);schedule();
  }
  canvas.onpointerdown=e=>{
    start=[e.clientX,e.clientY];
    canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];
  };
  canvas.onpointermove=e=>{
    if (!drag || !canvas.hasPointerCapture(e.pointerId))return;
    const ratio=135/(canvas.clientHeight*camera.zoom);
    rotate((drag[0]-e.clientX)*ratio,(e.clientY-drag[1])*ratio);
    drag=[e.clientX,e.clientY];
  };
  canvas.onpointerup=e=>{
    if(!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>6)return;
    const rect=canvas.getBoundingClientRect();
    const distance=p=>Math.hypot(p.x+rect.left-e.clientX,p.y+rect.top-e.clientY);
    const nearest=hits.sort((a,b)=>distance(a)-distance(b))[0];
    if(nearest&&distance(nearest)<13)layers.pick(nearest.event);
  };
  canvas.onlostpointercapture=()=>{drag=null;schedule();};
  canvas.onkeydown=e=>{
    const steps={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,10],ArrowDown:[0,-10]};
    if (Object.hasOwn(steps,e.key))rotate(...steps[e.key]);
    else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?-.25:.25);
    else return;
    e.preventDefault();
  };
  get('follow').onclick=()=>{camera.follow=!camera.follow;schedule();};
  get('recenter').onclick=()=>{Object.assign(camera,{lat:24,lon:10});select(selected);};
  get('closer').onclick=()=>zoom(.25);
  get('farther').onclick=()=>zoom(-.25);
  get('flat').onclick=()=>mode(false);
  get('sphere').onclick=()=>mode(true);
  craft.onchange=()=>select(+craft.value);
  new ResizeObserver(schedule).observe(canvas);
  document.addEventListener('consolechange',()=>{
    frozen=paused()?Date.now():undefined;
    if (!paused())compute(Date.now());
    schedule();
  });
  document.addEventListener('visibilitychange',schedule);
  document.addEventListener('setorbit',({detail})=>{select(detail.id);mode(detail.globe);});
  let tick=0;
  setInterval(()=>{if(!paused() && (++tick%10===0 || !reduced.matches))schedule();},1000);
  mode(!!document.querySelector('#operations, #observations'));
  return {update(payload){
    stale=payload?.stale ?? true;
    rows=payload?.data || [];
    if (!paused()) { compute(Date.now());schedule(); }
  }};
}
