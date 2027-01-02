import {eventLayers} from './earth/events.js';
import {manifest,stamp} from './solar-observatory/data.js';

export function layerMenu(panel,invalidate) {
  const stage=panel.querySelector('.globe-stage');
  stage.insertAdjacentHTML('beforeend',`
    <details class="earth-options">
      <summary><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m2 6 8-4 8 4-8 4zM2 10l8 4 8-4M2 14l8 4 8-4"/></svg>Layers</summary>
      <div class="earth-list">
        <label><input type="checkbox" name="aurora">Aurora forecast</label>
        <label><input type="checkbox" name="corona">Solar corona</label>
        <label><input type="checkbox" name="night" checked>Day / night</label>
        <label><input type="checkbox" name="grid">Coordinate grid</label>
        <label><input type="checkbox" name="sites">DSN stations</label>
        <label><input type="checkbox" name="paths" checked>Orbit path</label>
        <label><input type="checkbox" name="fleet" checked>Other spacecraft</label>
        <div><button type="button" data-pole="68">North pole</button><button type="button" data-pole="-68">South pole</button></div>
      </div>
    </details>
    <a class="corona-inset" href="/solar-observatory/?channel=c2" hidden>
      <strong>Solar corona</strong><span>Contacting SOHO…</span>
    </a>`);
  stage.insertAdjacentHTML('afterend','<div class="polar-status" hidden></div>');
  const menu=stage.querySelector('details'), inset=stage.querySelector('.corona-inset');
  const info=panel.querySelector('.polar-status'), oval=panel.querySelector('#oval');
  new ResizeObserver(()=>menu.style.setProperty('--menu-height',Math.max(110,stage.clientHeight-60)+'px')).observe(stage);
  const options={};
  const update=eventLayers(panel,options,invalidate,running);
  const inputs=menu.querySelectorAll('input');
  let busy=false,last=0;
  function running(){
    return !document.hidden && !document.body.classList.contains('paused') && panel.classList.contains('show-globe');
  }
  async function corona(){
    if(!options.corona || busy || !running() || Date.now()-last<300000)return;
    busy=true;
    try {
      const frame=(await manifest('c2')).at(-1);
      const img=new Image();
      img.alt='SOHO LASCO C2 coronagraph';
      img.src=frame.url;
      await img.decode();
      if(!running())return;
      inset.querySelector('img')?.remove();
      inset.prepend(img);
      inset.querySelector('span').textContent=stamp(frame.time);
      last=Date.now();
    }catch{
      inset.querySelector('img')?.remove();
      inset.querySelector('span').textContent='Image unavailable';
    }finally{busy=false;}
  }
  function apply(){
    for(const el of inputs)options[el.name]=el.checked;
    stage.querySelector('#globe-legend').hidden=!options.paths;
    inset.hidden=!options.corona;
    info.hidden=!options.aurora;
    if(options.aurora!== (oval.getAttribute('aria-pressed')==='true'))oval.click();
    update();
    corona();
    invalidate();
  }
  menu.onchange=apply;
  menu.ontoggle=()=>{if(menu.open)menu.querySelector('.earth-list').scrollTop=0;};
  menu.onkeydown=e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus();e.stopPropagation();}};
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.open=false;});
  for(const button of menu.querySelectorAll('button'))button.onclick=()=>{
    menu.open=false;
    invalidate(+button.dataset.pole);
  };
  panel.addEventListener('ovalchange',({detail})=>{
    options.aurora=detail.enabled;
    menu.querySelector('[name=aurora]').checked=options.aurora;
    info.hidden=!options.aurora;
    info.textContent=detail.text;
    options.overlay=detail.pixels;
    invalidate();
  });
  for(const type of ['visibilitychange','consolechange'])document.addEventListener(type,()=>{corona();update();});
  panel.addEventListener('modechange',()=>{corona();update();});
  setInterval(corona,60000);
  for(const el of inputs)options[el.name]=el.checked;
  return options;
}
