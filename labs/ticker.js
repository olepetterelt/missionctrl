import {$,el} from './common.js';
import {activities,barHeight,downlinks,selectActivity} from './activity.js';
import {bitrate} from '../deep-space/metrics.js';

const link=$('activity-link'),bars=$('downlinks'),next=$('activity-next');
const hover=matchMedia('(hover: hover)');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const columns=Array.from({length:14},(_,i)=>{
  const bar=el('span');
  bar.style.setProperty('--channel',i);
  bars.append(bar);
  return bar;
});
let state,items=[],lastRates;
function signals(feeds,now){
  const links=downlinks(feeds,now);
  const rates=links.map(l=>l.rate);
  const key=rates.join(',');
  if(lastRates===key)return;
  lastRates=key;
  // Show the busiest channels if there are more contacts than columns.
  const shown=rates.length>columns.length?[...rates].sort((a,b)=>b-a).slice(0,columns.length):rates;
  columns.forEach((bar,i)=>{
    const rate=shown[i];
    bar.classList.toggle('active',!!rate);
    bar.style.height=rate?barHeight(rate)+'%':'2px';
  });
  const text=rates.length?'NASA DSN · '+rates.length+' downlink'+(rates.length===1?'':'s')+' reporting '+bitrate(rates.reduce((a,b)=>a+b,0))+' total · Bars show individual rates on a log scale':'NASA DSN · No current downlink rates';
  bars.title=text;
  bars.setAttribute('aria-label',text);
}
function display(now,manual=false){
  const hold=motion.matches||link.matches(':focus')||next.matches(':focus-visible')||
    (hover.matches&&(link.matches(':hover')||next.matches(':hover')))||document.querySelector('dialog[open]');
  const previous=state?.id;
  state=selectActivity(items,state,now,{manual,hold});
  const item=items.find(i=>i.id===state?.id);
  next.disabled=items.length<2;
  const tag=item?.tag||'Mission';
  const text=item?.text||'No current updates · Browse missions';
  if($('activity-tag').textContent!==tag)$('activity-tag').textContent=tag;
  if($('activity-text').textContent!==text){
    $('activity-text').textContent=text;
    link.title=tag+' · '+text;
  }
  const href=item?.href||'/missions/';
  if(link.getAttribute('href')!==href)link.setAttribute('href',href);
  if(previous!==state?.id){
    link.dataset.topic=state?.id||'';
    if(!motion.matches)link.animate([{opacity:.35,transform:'translateY(2px)'},{opacity:1,transform:'none'}],{duration:340});
  }
  link.classList.toggle('urgent',item?.priority>=2);
}
const banner=$('mission-alert');
let dismissed;
try{dismissed=sessionStorage.getItem('missionctrl.dismissedArtemis');}catch{}
banner.querySelector('button').onclick=()=>{
  dismissed=banner.dataset.phase;
  banner.hidden=true;
  try{sessionStorage.setItem('missionctrl.dismissedArtemis',dismissed);}catch{}
};
function updateBanner(item){
  const phase=item?.priority===3?'launch':item?.priority===2?'coverage':item?.priority===1?'recent':'';
  banner.hidden=!phase||phase===dismissed;
  if(!banner.hidden){
    banner.dataset.phase=phase;
    const text=banner.querySelector('span');
    if(text.textContent!==item.text)text.textContent=item.text;
  }
}
export function drawTicker(feeds,now,checking,paused){
  if(paused){next.disabled=true;return;}
  signals(feeds,now);
  items=activities(feeds,now);
  updateBanner(items.find(item=>item.id==='artemis'));
  if(!items.length&&checking)items.push({id:'loading',tag:'Mission',text:'Checking for updates…',href:'/missions/',priority:0});
  display(now);
}
next.onclick=()=>display(Date.now(),true);
