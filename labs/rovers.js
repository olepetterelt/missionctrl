import { $, el, button, utc, get, setQuery } from './common.js';

const params = new URLSearchParams(location.search);
let rover = params.get('rover') === 'perseverance' ? 'perseverance' : 'curiosity';
let sol = /^\d{1,4}$/.test(params.get('sol')) ? params.get('sol') : '';
let request=0, page=0, current=0, all=[], visible=[], pinned, timer;
const label = row => row.rover+' · Sol '+row.sol+' · '+row.camera.replaceAll('_',' ');
const title = row => label(row)+(row.time?' · '+utc(row.time):'');
const link = (href, text) => {
  const node=el('a',text);
  node.href=href;node.target='_blank';node.rel='noopener';
  return node;
};

function stop() {
  clearInterval(timer);
  timer=null;
  $('play').textContent='Play sequence';
}
function enlarge(row) {
  stop();
  $('large').src=row.original;
  $('large').alt=title(row);
  $('full').href=row.original;
  $('zoom-area').classList.remove('enlarged');
  $('magnify').textContent='Zoom in';
  $('lightbox').showModal();
}
function frame(row, pin) {
  const fig=el('figure'), img=el('img'), caption=el('figcaption');
  img.alt=title(row);
  img.onclick=()=>enlarge(row);
  img.onerror=()=>{
    if(img.src!==row.original) img.src=row.original;
    else img.replaceWith(el('p','Preview unavailable. Try the original image below.'));
  };
  img.src=row.image;
  caption.append(el('span',(pin?'Pinned · ':'')+label(row),'code'),el('br'),
    row.time?utc(row.time):'Capture time unavailable',row.local?' · '+row.local+' Mars local time':'',el('br'),
    link(row.original,'Original ↗'),' · '+row.credit);
  if(pin) caption.append(' ',button('Enlarge pinned',()=>enlarge(row)));
  fig.append(img,caption);
  return fig;
}
function show(i) {
  if(!visible.length) return;
  const buttons=$('thumbs').children;
  buttons[current]?.setAttribute('aria-pressed','false');
  current=(i+visible.length)%visible.length;
  const row=visible[current], target=buttons[current];
  target.setAttribute('aria-pressed','true');
  const rail=$('thumbs');
  rail.scrollLeft+=target.getBoundingClientRect().left-rail.getBoundingClientRect().left-rail.clientWidth/2+40;
  $('slides').replaceChildren(...(pinned?[frame(pinned,true)]:[]),frame(row,false));
  $('pin').textContent=pinned?'Unpin':'Pin for comparison';
  $('count').textContent=(current+1)+' / '+visible.length;
  $('weather').hidden=rover!=='curiosity';
  $('atlas-link').href='/atlas/?body=mars&site='+rover+'&sol='+row.sol+'#traverse';
  $('weather').href='/mars/?sol='+row.sol;
  $('weather').textContent='Check sol '+row.sol+' weather →';
  $('play').disabled=all.filter(r=>r.camera===row.camera&&r.sol===row.sol).length<2;
}
function filter(keep) {
  stop();
  visible=all.filter(row=>!$('camera').value||row.camera===$('camera').value);
  $('controls').hidden=!visible.length;
  $('thumbs').replaceChildren(...visible.map((row,i)=>{
    const thumb=button('',()=>{stop();show(i);});
    const img=el('img');
    img.alt=title(row);img.loading='lazy';img.src=row.thumb;
    thumb.title=title(row);
    thumb.append(img);
    return thumb;
  }));
  if(visible.length) show(Math.max(0,visible.indexOf(keep)));
  else $('slides').replaceChildren();
}
async function load(append=false) {
  const id=++request;
  stop();
  if(!append) {
    page=0;all=[];
    $('camera').replaceChildren(new Option('All cameras',''));
    filter();
  }
  const next=append?page+1:0;
  const name=rover==='curiosity'?'Curiosity':'Perseverance';
  for(const key of ['curiosity','perseverance']) $('camera-'+key).setAttribute('aria-pressed',key===rover);
  $('archive').href='https://mars.nasa.gov/'+(rover==='curiosity'?'msl':'mars2020')+'/multimedia/raw-images/';
  $('sol').value=sol;
  $('notice').textContent='Contacting the '+name+' archive…';
  $('more').hidden=true;
  setQuery({rover,sol});
  let data;
  try {
    data=await get('/science?feed='+rover+'&page='+next+(sol!==''?'&sol='+sol:''));
  } catch {
    if(id!==request) return;
    $('notice').replaceChildren('NASA gallery unavailable. ',button('Retry',()=>load(append)));
    if(!append) {
      if(rover==='perseverance'){
        const fallback=el('p','Perseverance archive unavailable. ');
        const story=el('a','Read the featured mission story →');
        story.href='#perseverance';
        fallback.append(story);
        $('slides').replaceChildren(fallback);
        return;
      }
      const img=el('img'), fig=el('figure');
      img.src='/assets/curiosity-twilight-pia26805.jpg';
      img.alt='Curiosity twilight image';img.style.cursor='default';
      fig.append(img,el('figcaption','Archive feature · Curiosity at twilight · NASA/JPL-Caltech · PIA26805'));
      $('slides').replaceChildren(fig);
    }
    return;
  }
  if(id!==request)return;
  const old=visible[current], camera=$('camera').value;
  const seen=new Set(all.map(row=>row.original));
  const added=data.rows.filter(row=>!seen.has(row.original));
  all.push(...added.map(row=>({...row,rover:name})));
  page=next;
  $('notice').textContent=(all.length?all.length+' images loaded':'No images found')+' · '+name+(sol!==''?' · Sol '+sol:'')+' · Retrieved '+utc(data.updated);
  $('more').hidden=!data.more||!added.length;
  $('camera').replaceChildren(new Option('All cameras',''),...[...new Set(all.map(row=>row.camera))].sort().map(c=>new Option(c.replaceAll('_',' '),c)));
  $('camera').value=camera;
  filter(old);
}
$('lookup').onsubmit=e=>{e.preventDefault();sol=String(+$('sol').value);load();};
$('latest').onclick=()=>{sol='';load();};
for(const key of ['curiosity','perseverance']) $('camera-'+key).onclick=()=>{rover=key;sol='';load();};
$('more').onclick=()=>load(true);
$('camera').onchange=()=>filter();
$('next').onclick=()=>{stop();show(current+1);};
$('prev').onclick=()=>{stop();show(current-1);};
$('pin').onclick=()=>{stop();pinned=pinned?null:visible[current];show(current+(pinned?1:0));};
$('zoom').onclick=()=>enlarge(visible[current]);
$('magnify').onclick=()=>{$('magnify').textContent=$('zoom-area').classList.toggle('enlarged')?'Fit image':'Zoom in';};
$('close').onclick=()=>$('lightbox').close();
$('play').onclick=()=>{
  if(timer) return stop();
  const start=visible[current];
  const sequence=visible.map((r,i)=>({r,i})).filter(({r})=>r.camera===start.camera&&r.sol===start.sol).sort((a,b)=>a.r.time-b.r.time);
  let k=0;
  show(sequence[0].i);
  $('play').textContent='Pause';
  timer=setInterval(()=>{
    show(sequence[++k].i);
    if(k===sequence.length-1) stop();
  },1600);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
load();
