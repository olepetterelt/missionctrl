import {$,button,el,setQuery,utc} from '../labs/common.js';
import {topics,combine,filter} from './stories.js';
import {latest,press,labels} from './feeds.js';

const key='mc.reading.v1',date=$('date'),query=$('query'),publisher=$('publisher');
const params=new URLSearchParams(location.search);
const today=()=>new Date().toISOString().slice(0,10);
date.max=today();
date.value=params.get('date')||'';
let mode=date.value&&date.checkValidity()?'archive':params.get('view')==='saved'?'saved':'latest';
if(mode!=='archive')date.value=today();
let topic=Object.hasOwn(topics,params.get('topic'))?params.get('topic'):'';
let pending,checking=false;
let rows=[],limit=10,controller,offset=0,saved=[],blocked=false,loaded=false;
const read=()=>{
  const data=JSON.parse(localStorage.getItem(key)||'[]');
  if(!Array.isArray(data))throw Error();
  const valid=combine(data);
  if(valid.length!==data.length)throw Error();
  return valid;
};
function restore(){
  try{saved=read();blocked=false;}catch{blocked=true;}
  $('saved-count').textContent=saved.length;
}
function action(story){
  const node=button('',()=>{
    try{
      const list=read(),exists=list.some(r=>r.url===story.url);
      if(!exists&&list.length>=200){$('notice').textContent='Your list has 200 stories. Remove one to save another.';return;}
      const next=exists?list.filter(r=>r.url!==story.url):[...list,story];
      localStorage.setItem(key,JSON.stringify(next));
      restore();
      if(mode==='saved'){
        const old=[...$('articles').children].indexOf(node.closest('article'));
        populate(saved);
        const actions=$('articles').querySelectorAll('.save');
        (actions[Math.min(actions.length-1,old)]||$('editions').querySelector('[aria-pressed=true]')).focus({preventScroll:true});
      }else update();
      $('notice').textContent=exists?'Removed from saved stories.':'Saved in this browser.';
    }catch{$('notice').textContent='Unable to update saved stories. Check browser storage.';}
  });
  function update(){
    const on=saved.some(s=>s.url===story.url);
    node.textContent=on?'Saved ✓':'Save';
    node.setAttribute('aria-pressed',on);
    node.setAttribute('aria-label',(on?'Remove from saved stories · ':'Save · ')+story.title);
  }
  node.className='save';update();
  return node;
}
function article(story){
  const card=el('article'),head=el('div',null,'row spread'),meta=el('div',null,'meta');
  const link=externalFeedLink(story.url,story.title);
  link.setAttribute('aria-label',story.title+' (opens in a new tab)');
  const title=el('h2');
  title.append(link);
  const time=el('time',utc(story.time));time.dateTime=new Date(story.time).toISOString();
  meta.append(el('strong',story.source),time);
  head.append(meta,action(story));card.append(head,title);
  if(story.summary)card.append(el('p',story.summary+(story.summary.length===360?'…':'')));
  const tags=el('div',null,'row tags');
  for(const name of story.tags)tags.append(button(name,()=>{selectTopic(name);$('tools').scrollIntoView();}));
  if(tags.childElementCount)card.append(tags);
  return card;
}
function sync(){
  setQuery({topic,date:mode==='archive'?date.value:null,view:mode==='saved'?mode:null});
  for(const b of $('editions').children)b.setAttribute('aria-pressed',b.dataset.view===mode);
  $('archive-controls').hidden=mode!=='archive';
  $('previous-day').disabled=date.value<=date.min;$('next-day').disabled=date.value>=date.max;
}
function selectTopic(name){topic=name;sync();draw();}
for(const name of ['',...Object.keys(topics)]){
  const b=button(name||'All',()=>selectTopic(name));
  b.dataset.topic=name;$('topics').append(b);
}
function draw(reset=true){
  if(reset)limit=10;
  if(!loaded)return;
  const options={source:publisher.value,query:query.value};
  const base=filter(rows,options);
  for(const b of $('topics').children){
    const name=b.dataset.topic;
    const n=name?base.filter(s=>s.tags.includes(name)).length:base.length;
    b.textContent=(name||'All')+' '+n;
    b.setAttribute('aria-pressed',String(name===topic));
  }
  const shown=topic?base.filter(r=>r.tags.includes(topic)):base;
  const n=Math.min(limit,shown.length);
  $('counts').textContent=n+' of '+shown.length+' matching stories · '+rows.length+' loaded';
  $('articles').replaceChildren(...shown.slice(0,n).map(article));
  if(!n){
    const msg=rows.length?'No matching stories. Try another topic or reset filters.':
      mode==='saved'?'Select Save on a story to keep its headline and link here.':
      mode==='archive'?'No coverage loaded for this date. Try another day.':'No feeds available. Try refreshing or open Saved.';
    $('articles').append(el('p',msg,'empty'));
  }
  $('more').hidden=n===shown.length;
  $('older').hidden=!offset||!$('more').hidden;
}
function populate(items){
  rows=items;loaded=true;
  const choice=publisher.value;
  const sources=[...new Set(rows.map(r=>r.source))].sort();
  publisher.replaceChildren(new Option('All publishers',''),...sources.map(name=>new Option(name,name)));
  if(sources.includes(choice))publisher.value=choice;
  draw();
}
function status(results){
  const count=results.filter(r=>!r.stale).length;
  $('summary').textContent=count+' of '+results.length+' feeds available · '+utc(Date.now());
  $('checks').replaceChildren(...results.map(r=>{
    const line=el('div',null,'check');
    const label=r.key==='artemis'?'NASA mission log':labels[r.key];
    line.append(el('span',label),el('span',!r.stale?r.rows.length+' items':r.time?'Cached · '+utc(r.time):'Unavailable',r.stale?'cached':'ok'));
    return line;
  }));
}
async function load(append=false){
  if(mode==='archive'&&(!date.value||!date.checkValidity())){date.reportValidity();return;}
  controller?.abort();
  pending=null;
  $('incoming').hidden=true;
  controller=new AbortController();
  const {signal}=controller;
  sync();
  $('notice').textContent='';$('checks').replaceChildren();
  $('older').disabled=true;
  if(!append){
    loaded=false;offset=0;
    $('counts').textContent='Loading stories…';
    $('more').hidden=$('older').hidden=true;
    $('articles').replaceChildren();
    for(const b of $('topics').children)b.setAttribute('aria-pressed',b.dataset.topic===topic);
  }
  if(mode==='saved'){
    restore();
    $('summary').textContent=blocked?'Browser storage is unavailable or the saved list is unreadable.':'Headlines and links are saved only in this browser. The original articles stay with their publishers.';
    populate(saved);return;
  }
  $('summary').textContent='Checking sources…';
  try{
    if(mode==='latest'){
      const data=await latest(signal);
      if(signal.aborted)return;
      status(data.results);populate(data.rows);
    }else{
      const data=await press(date.value,signal,offset);
      if(signal.aborted)return;
      offset=data.next;
      $('summary').textContent='Spaceflight News API · '+date.value+' UTC. Coverage varies by date and publisher.';
      const old=limit;
      populate(append?combine([...rows,...data.rows]):data.rows);
      if(append){limit=old+10;draw(false);}
    }
  }catch{
    if(!signal.aborted){
      $('summary').textContent='Source unavailable. Try refreshing in a moment.';
      if(!append)populate([]);
    }
  }finally{if(!signal.aborted)$('older').disabled=false;}
}
for(const b of $('editions').children)b.onclick=()=>{
  mode=b.dataset.view;
  if(!date.value||!date.checkValidity())date.value=today();
  publisher.value='';load();
};
$('more').onclick=()=>{
  const index=limit;
  limit+=10;draw(false);
  $('articles').children[index]?.querySelector('h2 a').focus({preventScroll:true});
};
$('older').onclick=()=>load(true);
$('clear').onclick=()=>{query.value=publisher.value='';selectTopic('');};
$('refresh').onclick=()=>load();
query.oninput=publisher.onchange=()=>draw();
date.onchange=()=>load();
$('today').onclick=()=>{date.max=date.value=today();load();};
$('previous-day').onclick=()=>{date.stepDown();load();};
$('next-day').onclick=()=>{date.stepUp();load();};
window.addEventListener('storage',event=>{
  if(event.key!==key&&event.key!==null)return;
  restore();
  if(mode==='saved')populate(saved);else draw(false);
});
$('incoming').onclick=()=>{
  if(!pending)return;
  status(pending.results);populate(pending.rows);
  pending=null;$('incoming').hidden=true;
  $('refresh').focus({preventScroll:true});
};
setInterval(async()=>{
  date.max=today();
  if(document.hidden||mode!=='latest'||checking||!loaded)return;
  const {signal}=controller;
  checking=true;
  try{
    const data=await latest(signal);
    if(signal.aborted)return;
    status(data.results);
    const known=new Set(rows.map(r=>r.url));
    if(data.rows.some(r=>!known.has(r.url))){
      pending=data;
      $('incoming').hidden=false;
    }
  }finally{checking=false;}
},600000);
restore();load();renderAPOD($('apod-content'));
