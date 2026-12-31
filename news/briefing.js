import {$,el,utc} from '../labs/common.js';
import {press} from './feeds.js';
import {filter} from './stories.js';

const list=$('news-list'),topic=$('news-topic'),newer=$('news-new');
let articles=[],pending,checked;
function render(){
  const shown=filter(articles,{topic:topic.value}).slice(0,3);
  $('news-more').href=topic.value?'/news/?topic='+encodeURIComponent(topic.value):'/news/';
  list.replaceChildren(...shown.map(row=>{
    const card=externalFeedLink(row.url,'');
    card.className='news-item';
    card.append(el('div',row.title,'news-title'),el('div',row.source+' · '+utc(row.time),'news-meta'));
    return card;
  }));
  if(!shown.length)list.textContent=articles.length?'No matches among recent headlines. Open More for agency reports.':'Headlines unavailable.';
}
function apply(){
  if(pending){articles=pending;pending=null;}
  newer.hidden=true;
  render();
}
newer.onclick=()=>{apply();topic.focus({preventScroll:true});};
topic.onchange=apply;
export async function update(){
  try{
    const {rows}=await press('',new AbortController().signal);
    if(!rows.length)throw Error('Empty news feed');
    if(document.hidden||document.body.classList.contains('paused'))return;
    checked=Date.now();
    const changed=rows.length!==articles.length||rows.some((r,i)=>r.url!==articles[i]?.url||r.title!==articles[i]?.title);
    pending=changed?rows:null;
    if(!articles.length)apply();
    newer.hidden=!pending;
    $('news-updated').textContent='Spaceflight News API · Checked '+utc(checked);
  }catch{
    $('news-updated').textContent=checked?'Last available · '+utc(checked):'Feed unavailable';
    if(!articles.length)render();
  }
}
