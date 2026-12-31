import { $, el, button, setQuery, stats } from '../labs/common.js';
import { outcomes, flights, subset } from './log.js';

const params=new URLSearchParams(location.search);
const lookup=id=>flights.find(f=>f.id===Number(id));
let flight=lookup(params.get('flight'))||flights.at(-1);
let compare=lookup(params.get('compare'));
let shown=flights;
const stamp=f=>f.start.slice(0,10)+' · '+f.start.slice(11,19)+' UTC';
const gap=f=>f.gap?f.gap.toFixed(1)+' d':'First flight';
const label=f=>'Flight '+f.id;
const marker=key=>el('span',outcomes[key][1],'stage '+key);

for(const [key,[name]] of Object.entries(outcomes)){
  const block=el('span');
  block.append(marker(key),' '+name);
  $('legend').append(block);
}
for(const f of flights)$('other').append(new Option(label(f),f.id));

function draw(){
  const count=key=>shown.filter(f=>f[key]==='return').length;
  stats($('metrics'),[['Flights in view',shown.length+' / '+flights.length],['Booster returns',count('lower')],['Ship returns',count('upper')],['Reflown boosters',shown.filter(f=>f.prior).length]]);
  const matrix=$('matrix'),axis=el('div',null,'column axis');
  for(const text of ['Flight','Booster','Ship','Gap (days)'])axis.append(el('span',text));
  matrix.replaceChildren(axis);
  matrix.style.setProperty('--columns',shown.length);
  $('selected').replaceChildren();
  const scale=40/Math.max(...flights.map(f=>f.gap));
  for(const f of shown){
    $('selected').append(new Option(label(f),f.id));
    const cell=button('',()=>{
      choose(f);
      if(innerWidth<650)$('detail').scrollIntoView({block:'start'});
    });
    cell.className='column';
    cell.dataset.id=f.id;
    cell.title=label(f)+' · '+stamp(f)+' · '+f.title;
    cell.setAttribute('aria-label',label(f)+', booster '+outcomes[f.lower][0]+', ship '+outcomes[f.upper][0]+', '+gap(f));
    const bar=el('span',f.gap?String(Math.round(f.gap)):'—','gap'),fill=el('i');
    fill.style.height=f.gap*scale+'px';
    bar.append(fill);
    cell.append(el('b',String(f.id).padStart(2,'0')),marker(f.lower),marker(f.upper),bar);
    matrix.append(cell);
  }
}

function card(f){
  const article=el('article',null,'stack');
  const grid=el('div',null,'detail-grid'),detail=el('div',null,'stack');
  // Schematic only. Stage colors correspond to the selected column.
  const picture=el('div');
  picture.innerHTML=`<svg viewBox="0 0 86 206" aria-hidden="true" fill="none" stroke-width="1.4">
    <path stroke="#365471" d="M6 6v194m74-194v194M3 84h80M3 5h8m64 0h8M3 200h8m64 0h8"/>
    <g class="${f.upper}" stroke="currentColor" fill="currentColor" fill-opacity=".12">
      <path d="M30 80V36Q31 19 43 5Q55 19 56 36V80Z M30 36L23 34L30 22H34 M56 36L63 34L56 22H52 M30 55L16 75V79H30 M56 55L70 75V79H56"/>
      <path d="M30 43h26M30 68h26M43 6v73" opacity=".5"/>
    </g>
    <g class="${f.lower}" stroke="currentColor" fill="currentColor" fill-opacity=".12">
      <path d="M30 88H56V189H30Z M30 95H17V90H30M56 95H69V90H56M30 154L23 178V188H30M56 154L63 178V188H56"/>
      <path d="M30 104h26M30 145h26M30 173h26M37 89v99M49 89v99" opacity=".5"/>
      <path d="M33 190l-3 8h8l-2-8m6 0-3 8h8l-3-8m6 0-2 8h8l-3-8"/>
    </g></svg>`;
  const vehicles=el('div',null,'vehicles');
  for(const [kind,serial,outcome] of [['Super Heavy',f.booster,f.lower],['Starship',f.ship,f.upper]]){
    const box=el('div'),copy=el('span');
    copy.append(el('small',kind+' · '+serial),outcomes[outcome][0]);
    box.append(marker(outcome),copy);vehicles.append(box);
  }
  detail.append(el('div',label(f)+' · '+stamp(f),'code'),el('h3',f.title),vehicles,el('p',f.summary));
  grid.append(picture,detail);
  const facts=el('dl',null,'readings');
  stats(facts,[['Launch site','Starbase '+f.pad],['Previous gap',gap(f)],['Booster use',f.prior?'Reflight':'First use'],['Orbital ID',f.orbit||'—']]);
  const actions=el('div',null,'strip note');
  const link=el('a','Launch Library record ↗');
  link.href=f.catalog;link.target='_blank';link.rel='noopener';
  actions.append(link);
  const otherUse=flights.find(row=>row!==f&&row.booster===f.booster);
  if(otherUse&&otherUse!==compare&&otherUse!==flight)actions.append(button('Compare '+f.booster+' on '+label(otherUse),()=>{compare=otherUse;choose(f);}));
  article.append(grid,facts,actions);
  return article;
}

function choose(next,save=true){
  if(next===compare)compare=next===flight?undefined:flight;
  flight=next;
  const index=shown.indexOf(flight);
  $('previous').disabled=index===0;
  $('next').disabled=index===shown.length-1;
  $('selected').value=flight.id;
  for(const option of $('other').options)option.disabled=Number(option.value)===flight.id;
  $('other').value=compare?.id||'';
  const matrix=$('matrix');
  for(const node of matrix.querySelectorAll('button')){
    const selected=Number(node.dataset.id)===flight.id;
    node.setAttribute('aria-pressed',selected);
    if(!selected)continue;
    const left=node.getBoundingClientRect().left-matrix.getBoundingClientRect().left;
    if(left<matrix.firstChild.offsetWidth+10||left+node.offsetWidth>matrix.clientWidth){
      matrix.scrollLeft+=left-matrix.clientWidth*.6;
    }
  }
  $('detail-cards').replaceChildren(card(flight));
  $('difference').hidden=!compare;
  if(compare){
    $('detail-cards').append(card(compare));
    const days=Math.abs(Date.parse(flight.start)-Date.parse(compare.start))/86400000;
    $('difference').textContent=days.toFixed(1)+' days between launches · '+(flight.booster===compare.booster?'Same booster on both flights':'Different boosters')+' · '+(flight.pad===compare.pad?'Same launch pad':'Different launch pads');
  }
  if(save)setQuery({flight:flight.id,compare:compare?.id});
}
$('previous').onclick=()=>choose(shown[shown.indexOf(flight)-1]);
$('next').onclick=()=>choose(shown[shown.indexOf(flight)+1]);
$('selected').onchange=e=>choose(lookup(e.target.value));
$('other').onchange=e=>{compare=lookup(e.target.value);choose(flight);};
$('filter').onchange=e=>{
  shown=subset(e.target.value);
  draw();choose(shown.includes(flight)?flight:shown.at(-1));
};
draw();choose(flight,false);
