import { el, button } from './common.js';

const keywords={
  radar:'deep space radar spacecraft orbits signal light time voyage voyager webb parker europa clipper lucy new horizons',
  earth:'globe wildfires earthquakes USGS storm tracks volcanoes NASA EONET cloud cover MODIS',
  'artemis-live':'Artemis III 3 NASA launch room live stream webcast countdown pad weather tanking telemetry SLS Orion',
  'artemis-replay':'Orion Integrity trajectory NASA JPL playback lunar flyby',
  'space-stations':'iss tiangong station modules docking ports spacewalks expedition 75',
  astronauts:'astronauts biographies cosmonauts crews missions spacesuits EVA comparison',
  moons:'moons natural satellites orbital motion compare gravity orbit simulation',
  news:'space news archive by date agency reports saved stories NASA ESA',
  'space-weather':'NOAA SWPC storms geomagnetic solar wind Bz Kp alerts outlook radio blackout',
  'orbit-lab':'orbit simulator kepler speed gravity period moon altitude physics calculator',
  artemis:'sls orion lunar landing moon', 'deep-space':'dsn signals radio antennas goldstone madrid canberra horizons voyager delay',
  'mars-rovers':'perseverance curiosity raw cameras pictures nasa', mars:'gale crater weather pressure temperature curiosity',
  'solar-observatory':'sun corona space weather flares solar wind', 'solar-system':'orbits distance light time',
  sky:'stargazing meteor showers planets',aurora:'northern lights kp solar wind', 'near-earth-objects':'asteroids close approaches',
  exoplanets:'transits alien worlds comparison discovery', 'moon-planner':'lunar phases moonrise moonset',
  satellites:'iss pass planner sightings sky chart orbital tracks spacecraft directory hubble webb voyager gps', 'observing-calendar':'events tonight stargazing journal observations dark sky seven nights', launches:'schedule countdown rockets'
};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
const style=`
#site-nav .mc-find {display:flex;align-items:center;justify-content:center;flex:0 0 32px;width:32px;height:32px;background:#151e2a;color:#a1cbf2;border:1px solid #314052;border-radius:7px;margin-left:6px;cursor:pointer}
#site-nav .mc-find:hover {background:#203958}
body:has(#mc-finder[open]){overflow:hidden}
#mc-finder{box-sizing:border-box;position:fixed;inset:0;margin:8dvh auto auto;width:min(610px,94vw);max-height:84dvh;overflow:auto;padding:16px;border-radius:14px;border:1px solid #354459;background:#10151d;color:#dde8f8;font:14px/1.5 system-ui;box-shadow:0 20px 100px #000b;color-scheme:dark}
#mc-finder::backdrop{background:#020610b8;backdrop-filter:blur(4px)}
#mc-finder *{box-sizing:border-box}
#mc-finder .find-bar{display:flex;align-items:center;flex-wrap:wrap;gap:7px;margin-bottom:10px}
#mc-finder input[type=search]{min-width:0;flex:1;font:16px system-ui;background:#0a0f16;color:#fafcff;border-radius:7px;padding:11px;border:1px solid #465b73}
#mc-finder button{cursor:pointer;background:#192432;border:1px solid #334761;border-radius:6px;padding:7px 10px;font:13px system-ui;color:#bfd5eb;min-height:34px}
#mc-finder :is(input,button,a):focus-visible{outline:2px solid #6fc4ff}
#mc-finder button[aria-pressed=true]{color:#ffcf76;border-color:#96753d}
#mc-finder .find-line{display:flex;align-items:center;gap:8px;border-bottom:1px solid #263342}
#mc-finder a{flex:1;padding:10px;color:#e2ebf8;font-weight:550;display:flex;align-items:center;justify-content:space-between;gap:8px;text-decoration:none;overflow-wrap:anywhere;border-radius:5px}
#mc-finder a:hover,#mc-finder a.highlight{background:#1b3149;color:#92d5ff}
#mc-finder small,#mc-finder label{color:#a2b5cf;font-size:12px;font-weight:400}
#mc-finder label{display:flex;align-items:center;gap:6px}
#mc-finder .find-results{max-height:48dvh;overflow:auto;overscroll-behavior:contain;margin-top:8px}
#mc-finder .find-line button{font-size:20px;padding:3px 9px}
@media(max-width:470px){body:has(.mc-find) .nav-rovers{display:none}#mc-finder{margin-top:3dvh;padding:12px;max-height:94dvh}}
@media(min-width:1360px) and (max-width:1470px){body:has(.mc-find) #site-nav .nav-clock{display:none}}
`;
const settingsKey='missionctrl.find.v1';
function readSettings(){
  try {
    const data=JSON.parse(localStorage.getItem(settingsKey));
    if(data&&Array.isArray(data.saved)&&Array.isArray(data.recent))return data;
  }catch{}
  return {saved:[],recent:[],remember:false};
}

export function install(nav,pages,page) {
  document.head.append(el('style',style));
  const open=button('',show);
  open.className='mc-find';
  open.title='Search MissionCtrl (Ctrl / ⌘ K)';
  open.setAttribute('aria-label','Search MissionCtrl');
  open.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>';
  nav.querySelector('.nav-right').prepend(open);
  const dialog=el('dialog');
  dialog.id='mc-finder';dialog.setAttribute('aria-label','Search MissionCtrl');
  dialog.innerHTML=`<div class="find-bar">
    <input type="search" aria-label="Search pages and objects" autocomplete="off" placeholder="Search pages, missions, worlds…" autofocus>
    <button type="button" id="find-close">Close</button>
    </div><div class="find-bar"><button id="find-save"></button><button id="find-saved">Favorites</button>
      <label><input type="checkbox" id="find-remember">Remember recent views</label>
    </div>
    <small role="status"></small><div class="find-results"></div>`;
  document.body.append(dialog);
  const $=s=>dialog.querySelector(s);
  const input=$('input'),results=$('.find-results'),settings=readSettings();
  let memory=false,savedOnly=false,loaded=false,objects=[],cursor=-1;
  const labels=Object.fromEntries(pages.map(p=>[p.id,p.label]));
  const list=pages.map(p=>({href:p.href,label:p.label,group:'Page',keys:keywords[p.id]||''}));
  list.push({href:'/observing-calendar/#conditions',label:'Cloud forecast',group:'Observing Calendar',keys:'sky conditions wind precipitation weather 48 hours'});
  for(const name of ['Moon','Phobos','Deimos','Io','Europa','Ganymede','Callisto','Mimas','Enceladus','Tethys','Dione','Rhea','Titan','Iapetus','Miranda','Ariel','Umbriel','Titania','Oberon','Proteus','Triton']){
    list.push({href:'/moons/?moon='+name,label:name,group:'Moon Explorer',keys:'natural satellite orbit'});
  }
  for(const id of ['11','12','14','15','16','17'])list.push({href:'/atlas/?body=moon&site=apollo'+id,label:'Apollo '+id,group:'Moon atlas',keys:'landing site'});
  for(const label of ['Perseverance','Curiosity','Spirit','Opportunity','InSight'])list.push({href:'/atlas/?body=mars&site='+label.toLowerCase(),label,group:'Mars atlas',keys:'landing site route'});
  for(const id of ['I','II','III','IV','V'])list.push({href:'/artemis/?flight='+id,label:'Artemis '+id,group:'Flight tour',keys:'moon orion lunar artemis '+['','I','II','III','IV','V'].indexOf(id)});
  for(const id of ['I','II'])list.push({href:'/artemis-replay/?flight='+id,label:'Replay Artemis '+id,group:'Orion flight path',keys:'Artemis '+id+' replay lunar flyby'});
  for(let id=1;id<=16;id++)list.push({href:'/starship/?flight='+id,label:'Starship Flight '+id,group:'Flight record',keys:'ift '+id});
  for(const [craft,label] of [[-31,'Voyager 1'],[-32,'Voyager 2'],[-170,'JWST'],[-98,'New Horizons'],[-159,'Europa Clipper']]){
    list.push({href:'/deep-space/?craft='+craft+'#delay-tool',label,group:'Signal delay',keys:'light travel time'});
  }
  const allowed=new Set(pages.map(p=>p.href));
  function clean(items){
    return items.filter(item=>{
      try {
        const url=new URL(item.href,location.origin);
        return url.origin===location.origin&&allowed.has(url.pathname)&&typeof item.label==='string';
      }catch{return false;}
    });
  }
  settings.saved=clean(settings.saved);settings.recent=clean(settings.recent);
  function save(){
    try{localStorage.setItem(settingsKey,JSON.stringify(settings));}catch{memory=true;}
  }
  function current(){
    const url=new URL(location.href);
    const params=new URLSearchParams();
    for(const k of ['body','site','item','station','module','walker','view','units','flight','step','planet','compare','rover','sol','craft','track','at','from','to','a','b','launch','object','event','phase','low','high']){
      if(url.searchParams.has(k))params.set(k,url.searchParams.get(k).slice(0,180));
    }
    url.search=params.toString();
    const context=['item','station','module','walker','flight','planet','rover','track','site','a','b','object','event'].map(k=>params.get(k)).filter(Boolean);
    if(page==='orbit-lab'){
      if(params.has('body'))context.push(params.get('body'));
      if(params.has('low')&&params.has('high'))context.push(params.get('low')+' × '+params.get('high')+' km');
    }
    if(page==='starship'&&params.has('compare'))context.push('vs '+params.get('compare'));
    if(params.has('sol'))context.push('Sol '+params.get('sol'));
    if(params.has('step'))context.push('Step '+params.get('step'));
    if(page==='deep-space'&&params.has('craft'))context.push(document.querySelector('#destination option:checked')?.textContent);
    return {label:[labels[page]||document.title,...context].join(' · '),href:url.pathname+url.search+url.hash,group:'Saved view'};
  }
  const isSaved=item=>settings.saved.some(s=>s.href===item.href);
  function favorite(item){
    if(isSaved(item))settings.saved=settings.saved.filter(s=>s.href!==item.href);
    else settings.saved.unshift({href:item.href,label:item.label,group:item.group});
    save();render();
  }
  function remember(){
    if(!settings.remember)return;
    const view=current();
    settings.recent=[view,...settings.recent.filter(s=>s.href!==view.href)].slice(0,8);
    save();
  }
  remember();
  $('#find-remember').checked=settings.remember;
  $('#find-remember').onchange=e=>{
    settings.remember=e.target.checked;
    if(!settings.remember)settings.recent=[];
    else remember();
    save();render();
  };
  $('#find-close').onclick=()=>dialog.close();
  $('#find-save').onclick=()=>favorite(current());
  $('#find-saved').onclick=()=>{savedOnly=!savedOnly;input.value='';render();input.focus();};
  function render() {
    cursor=-1;
    const q=norm(input.value);
    const saved=isSaved(current());
    $('#find-save').textContent=saved?'★ Saved view':'☆ Save this view';
    $('#find-save').setAttribute('aria-pressed',saved);
    $('#find-saved').textContent='Favorites ('+settings.saved.length+')';
    $('#find-saved').setAttribute('aria-pressed',savedOnly);
    let items=savedOnly?settings.saved:[...settings.saved,...settings.recent.map(r=>({...r,group:'Recent'})),...list];
    if(q){
      if(!savedOnly&&q.length>=2)items=items.concat(objects);
      const score=row=>norm(row.label)===q?0:norm(row.label).startsWith(q)?1:2;
      items=items.filter(row=>norm(row.label+' '+(row.keys||'')+' '+row.group).includes(q)).sort((a,b)=>score(a)-score(b));
    }
    const unique=[...new Map(items.reverse().map(x=>[x.href,x])).values()].reverse();
    const summary=unique.length?unique.length>40?'First 40 of '+unique.length+' matches · refine your search':'Enter opens the first result · ↑ ↓ to choose':savedOnly?'Save a view or use a star to add favorites.':'No results. Try a shorter name.';
    $('small').textContent=memory?'Storage unavailable · changes last for this page only':summary;
    results.replaceChildren(...unique.slice(0,40).map(item=>{
      const row=el('div',null,'find-line');
      const a=el('a',item.label);a.href=item.href;a.append(el('small',item.group));
      const star=button(isSaved(item)?'★':'☆',()=>favorite(item));
      star.setAttribute('aria-label','Favorite '+item.label);
      star.setAttribute('aria-pressed',isSaved(item));
      a.onclick=()=>dialog.close();
      row.append(a,star);return row;
    }));
  }
  async function load() {
    if(loaded)return;
    loaded=true;
    try {
      const profiles=await (await fetch('/labs/profiles.json')).json();
      for(const [id,label] of profiles){
        list.push({href:'/'+id+'/?item='+encodeURIComponent(label),label,group:labels[id]});
        if(id==='planets')list.push({href:'/solar-system/?track='+label,label,group:'3D orbit'});
      }
      if(dialog.open)render();
    }catch{loaded=false;}
  }
  let loading=false;
  async function worlds(){
    if(objects.length||loading||norm(input.value).length<2)return;
    loading=true;
    try{
      const data=await (await fetch('/labs/planets.json')).json();
      objects=data.rows.map(([label,host])=>({label,keys:host,group:'Exoplanet',href:'/exoplanets/?planet='+encodeURIComponent(label)}));
      if(dialog.open&&cursor<0)render();
    }catch{}finally{loading=false;}
  }
  function show(){
    if(dialog.open)return;
    if(document.querySelector('dialog[open]'))return;
    input.value='';savedOnly=false;
    render();dialog.showModal();input.focus();load();
  }
  input.oninput=()=>{render();worlds();};
  input.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();dialog.close();return;}
    const links=[...results.querySelectorAll('a')];
    if(!links.length)return;
    if(e.key==='Enter'){e.preventDefault();links[Math.max(0,cursor)].click();return;}
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    links[cursor]?.classList.remove('highlight');
    cursor=cursor===-1?(e.key==='ArrowDown'?0:links.length-1):(cursor+(e.key==='ArrowDown'?1:-1)+links.length)%links.length;
    links[cursor].classList.add('highlight');
    links[cursor].scrollIntoView({block:'nearest'});
  };
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
      e.preventDefault();if(dialog.open)dialog.close();else show();
    }
  });
}
