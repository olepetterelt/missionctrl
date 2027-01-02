import {$,el} from './common.js';
import {drawTicker} from './ticker.js?v=alert1';
import {describe,sources} from './feed-state.js';

const dialog=$('feeds-dialog'),open=$('feeds-open'),filter=$('feeds-filter');
const health=$('activity-health');
const paused=()=>document.hidden||document.body.classList.contains('paused');
const entries=Object.keys(sources).map(id=>{
  const row=el('div',null,'feed-line'),meta=el('div'),link=el('a',sources[id][0]),source=el('small');
  const state=el('strong'),when=el('div'),age=el('span'),stamp=el('small');
  link.href=sources[id][3];meta.append(link,source);when.append(age,stamp);row.append(meta,state,when);
  $('feeds-list').append(row);
  return {id,row,source,state,age,stamp};
});
const put=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
let frozen,frozenFeeds;
function draw(){
  if(document.hidden)return;
  if(!paused()){frozen=null;frozenFeeds=null;}
  else if(!frozen){frozen=Date.now();frozenFeeds=new Map(window.dashboardFeeds);}
  const now=frozen||Date.now();
  let current=0,checking=0,estimates=0,last=0,missing=0;
  for(const item of entries){
    const {id,row,source,state,age,stamp}=item;
    const data=describe(id,(frozenFeeds||window.dashboardFeeds).get(id),now);
    if(data.kind==='Current')current++;
    else if(data.kind==='Estimate')estimates++;
    else if(data.kind==='Last known')last++;
    else if(data.kind==='Unavailable')missing++;
    else checking++;
    if(!dialog.open)continue;
    row.hidden=filter.checked&&data.kind==='Current';
    row.dataset.state=data.kind;
    put(source,data.source+' · '+data.limit+' limit');
    put(state,data.kind);
    put(age,data.when?data.age+' ago':'—');
    put(stamp,data.when?new Date(data.when).toISOString().slice(0,19).replace('T',' '):'');
  }
  const count=entries.length;
  put(open,'Feeds · '+current+'/'+count);
  open.dataset.warn=String(last+missing>0);
  open.title=current+' of '+count+' sources current. View report times and estimates.';
  put($('activity-count'),current+'/'+count);
  health.dataset.state=last+missing?'issue':checking?'checking':estimates?'estimate':'current';
  health.title=open.title;
  health.setAttribute('aria-label',open.title);
  drawTicker(window.dashboardFeeds,now,checking,!!frozen);
  if(!dialog.open)return;
  const text=[[current,'current'],[estimates,'estimated'],[last,'last known'],[missing,'unavailable'],[checking,'checking']]
    .filter(([n])=>n>0).map(([n,label])=>n+' '+label).join(' · ');
  put($('feeds-overview'),(frozen?'Paused · ':'')+text);
  $('feeds-empty').hidden=!filter.checked||current!==count;
}
health.onclick=open.onclick=()=>{dialog.showModal();draw();};
filter.onchange=draw;
document.addEventListener('consolechange',draw);
document.addEventListener('visibilitychange',draw);
setInterval(draw,1000);
draw();
