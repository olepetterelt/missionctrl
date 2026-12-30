const items={
  iss:['ISS telemetry','.iss-readout'], weather:['Space weather','.weather-readout'],
  launch:['Next launch','.briefing-launch'], network:['Deep Space Network','.network'], events:['Event log','.event-panel']
};
const defaults=[
  {name:'Flight',id:25544,globe:true,panels:['iss','weather','launch']},
  {name:'Network',id:20580,globe:true,panels:['network','events']},
  {name:'Ground',id:25544,globe:false,panels:['weather','events']}
];
export function readBoard(index,storage) {
  const fallback=defaults[index];
  try {
    const value=JSON.parse(storage.getItem('mission-board-'+index));
    if(typeof value?.name==='string' && value.name.trim() && typeof value.globe==='boolean' &&
       Number.isInteger(value.id) && Array.isArray(value.panels) && value.panels.length<=3 &&
       new Set(value.panels).size===value.panels.length && value.panels.every(k=>Object.hasOwn(items,k)))return value;
  }catch{}
  return fallback;
}

export function setupBoards() {
  const $=s=>document.querySelector(s);
  const editor=$('#layout-editor');
  let storage;
  try {storage=window.localStorage;} catch{}
  const boards=defaults.map((_,i)=>readBoard(i,storage));
  const url=new URL(location.href);
  const start=Number(url.searchParams.get('board'))-1;
  let index=boards[start]?start:0;
  let previous;
  const original=Object.values(items).map(([,selector])=>$(selector));
  const grid=$('.console-grid'), side=$('.readouts');
  function apply(active) {
    const board=boards[index];
    if(active) {
      previous ??= {id:+$('#craft').value,globe:$('.orbit-panel').classList.contains('show-globe')};
      // Keep hidden panels mounted so their feeds keep the same DOM targets.
      $('.signal-row').append(...original);
      side.append(...board.panels.map(id=>$(items[id][1])));
      side.style.gridTemplateRows='repeat('+Math.max(1,board.panels.length)+',auto)';
      grid.classList.toggle('solo',!board.panels.length);
    }else{
      side.replaceChildren(...original.slice(0,3));
      $('.signal-row').replaceChildren(...original.slice(3));
      side.style.gridTemplateRows='';
      grid.classList.remove('solo');
    }
    if(active || previous)document.dispatchEvent(new CustomEvent('setorbit',{detail:active?board:previous}));
    if(!active) previous=undefined;
    $('#ops-title').textContent=active?board.name:'Science operations';
  }
  document.addEventListener('wallchange',e=>apply(e.detail));
  editor.innerHTML=`<form>
    <div class="ops-label"><h2 id="layout-title">Wallboard layout</h2><button type="button" id="dismiss" aria-label="Close">×</button></div>
    <label>Display profile<select id="profile"></select></label>
    <label>Display name<input id="board-name" maxlength="32" required></label>
    <div class="board-pair"><label>Main view<select id="board-view"><option value="3d">3D Earth</option><option value="map">ISS ground track</option></select></label>
    <label>Spacecraft<select id="board-craft"></select></label></div>
    <fieldset><legend>Side panels · top to bottom</legend></fieldset>
    <p class="stamp" id="board-info" role="status"></p>
    <div class="board-actions"><button type="button" id="reset-board">Reset</button><button type="submit" value="open">Open in new tab ↗</button><button type="submit" value="show">Show here</button></div>
  </form>`;
  const profile=$('#profile'),craft=$('#board-craft'),view=$('#board-view'),info=$('#board-info');
  const slots=Array.from({length:3},(_,i)=>{
    const select=document.createElement('select');
    select.setAttribute('aria-label','Panel '+(i+1));
    select.add(new Option('None',''));
    for(const [id,[name]] of Object.entries(items))select.add(new Option(name,id));
    editor.querySelector('fieldset').append(select);
    return select;
  });
  view.onchange=()=>craft.disabled=view.value==='map';
  function fill(board) {
    $('#board-name').value=board.name;
    view.value=board.globe?'3d':'map';
    craft.replaceChildren(...Array.from($('#craft').options,o=>new Option(o.text,o.value)));
    craft.value=String(board.id);
    view.onchange();
    slots.forEach((slot,i)=>slot.value=board.panels[i]||'');
    info.textContent='Each profile is saved on this browser when opened. Use a separate tab for each screen.';
  }
  profile.onchange=()=>fill(boards[+profile.value]);
  $('#layout').onclick=()=>{
    profile.replaceChildren(...boards.map((b,i)=>new Option((i+1)+' · '+b.name,i)));
    profile.value=String(index);
    profile.onchange();editor.showModal();
  };
  $('#dismiss').onclick=()=>editor.close();
  $('#reset-board').onclick=()=>fill(defaults[+profile.value]);
  editor.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const panels=slots.map(s=>s.value).filter(Boolean);
    if(new Set(panels).size!==panels.length){info.textContent='Choose each panel once, or select None.';return;}
    const i=+profile.value;
    const board=boards[i]={name:$('#board-name').value.trim() || defaults[i].name,
      id:+craft.value,globe:view.value==='3d',panels};
    try {storage.setItem('mission-board-'+i,JSON.stringify(board));}
    catch {if(e.submitter.value==='open'){info.textContent='Browser storage unavailable. Use Show here for a temporary layout.';return;}}
    if(e.submitter.value==='open'){
      const tab=window.open('/?board='+(i+1),'_blank');
      if(!tab){info.textContent='The browser blocked this tab. Use Show here instead.';return;}
      tab.opener=null;
    }else{
      index=i;
      editor.close();
      if(document.body.classList.contains('wallboard'))apply(true);
      else $('#wall').click();
    }
  };
  if(boards[start])wallboard(true);
}
