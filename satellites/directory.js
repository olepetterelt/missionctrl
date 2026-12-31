import {$,el,button,stats,utc} from '../labs/common.js';
import {duration,delayAt} from '../deep-space/metrics.js';
import {craft} from './craft.js';

const group=$('family'),search=$('craft-search'),dialog=$('craft-dialog');
const colors=['#8cc7ff','#d4affa','#7ce0cb','#ffba8c','#e5cb85','#bdbbff'];
const groups=[...new Set(craft.map(c=>c.group))];
for(const family of groups)group.add(new Option(family,family));
let selected,signal,timer;
function detail(){
  const c=selected;
  const fields=[['First launch',c.year],['Operator / partners',c.agency],['Region',c.region]];
  if(c.signal){
    const now=Date.now(),delay=signal&&delayAt(signal,now);
    if(delay){
      fields.push(['Distance from Earth','≈ '+(Math.round(delay*299792.458/100)*100).toLocaleString('en-US')+' km'],
        ['One-way signal','≈ '+duration(delay)],['Return trip','≈ '+duration(delay*2)],['JPL Horizons',utc(now)]);
    }else fields.push(['Signal estimate',signal===undefined?'Checking JPL…':'Unavailable']);
  }
  stats($('craft-details'),fields);
}
async function update(c){
  if(!dialog.open||selected!==c||!c.signal)return;
  if(!signal||!delayAt(signal,Date.now())){
    let next;
    try{
      const res=await fetch('/dsn?id='+c.signal,{signal:AbortSignal.timeout(11000)});
      if(res.ok){
        const value=await res.json();
        if(delayAt(value,Date.now()))next=value;
      }
    }catch{}
    if(!dialog.open||selected!==c)return;
    signal=next||null;
  }
  detail();
  timer=setTimeout(()=>update(c),signal?10000:60000);
}
dialog.onclose=()=>{clearTimeout(timer);selected=null;};
function open(c){
  selected=c;signal=undefined;
  $('craft-name').textContent=c.name;
  $('craft-meta').textContent=c.group+' · '+c.feature;
  $('craft-story').textContent=c.story;
  detail();
  const links=$('craft-links');
  links.replaceChildren();
  function link(text,url){
    const a=el('a',text);a.href=url;links.append(a);
  }
  if(c.sat)link('Plan a pass','/satellites/?sat='+c.sat+'#planner');
  if(c.signal)link('Signal tracker','/deep-space/?craft='+c.signal+'#delay-tool');
  if(c.route)link(c.action,c.route);
  link('Mission source ↗',c.source);
  dialog.showModal();update(c);
}
function render(){
  const query=search.value.trim().toLowerCase();
  const rows=craft.filter(c=>(!group.value||c.group===group.value)&&
    [c.name,c.feature,c.group,c.agency,c.region,c.story,String(c.year)].some(v=>v.toLowerCase().includes(query)));
  $('craft-count').textContent=rows.length?rows.length+' of '+craft.length+' profiles':'No matches. Try another topic.';
  $('sat-grid').replaceChildren(...rows.map(c=>{
    const card=button('',()=>open(c));card.className='sat-card';
    card.style.setProperty('--tint',colors[groups.indexOf(c.group)]);
    card.append(el('small',c.group+' · '+c.year),el('strong',c.name),el('span',c.feature),
      el('em',c.signal?'Signal & details →':c.sat?'Passes & details →':'Mission details →'));
    return card;
  }));
}
search.oninput=group.onchange=render;
render();
