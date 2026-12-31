import {combine,day,endpoint,filter} from './stories.js';

const sources={nasa:'NASA',science:'NASA Science',esa:'ESA',artemis:'NASA Artemis',lunar:'NASA Artemis',research:'NASA Mars'};
export const labels={...sources,press:'Spaceflight News API'};

async function fetchFeed(url,signal){
  const response=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(11000)])});
  if(!response.ok)throw Error('Feed unavailable');
  return response;
}
async function rss(key,signal){
  const response=await fetchFeed('/exploration-feed?feed='+key,signal);
  // Some NASA Science channels omit a space between XML namespace declarations.
  const text=(await response.text()).replace(/<rss\b[^>]*>/i,tag=>tag.replace(/"(?=xmlns:)/g,'" '));
  const xml=new DOMParser().parseFromString(text,'application/xml');
  if(xml.querySelector('parsererror'))throw Error('Invalid RSS');
  return [...xml.querySelectorAll('channel > item')].slice(0,40).map(node=>{
    const value=id=>node.querySelector(id)?.textContent?.trim()||'';
    return {title:value('title'),url:value('link'),time:Date.parse(value('pubDate')),source:sources[key]};
  });
}
export async function press(date,signal,offset=0){
  const response=await fetchFeed(endpoint(date,offset),signal);
  const data=await response.json();
  if(!Array.isArray(data.results))throw Error('No articles');
  const rows=combine(data.results.map(r=>({time:Date.parse(r?.published_at),source:r?.news_site,
    title:r?.title,url:r?.url,summary:r?.summary})));
  if(data.results.length&&!rows.length)throw Error('Invalid articles');
  const since=Date.parse(date+'T00:00:00Z');
  return {rows:date?filter(rows,{since,until:since+day}):rows,
    next:data.next&&data.results.length?offset+data.results.length:0};
}
export async function latest(signal){
  const results=await Promise.all(Object.keys(labels).map(async key=>{
    const cache='mc.news.feed.'+key;
    const now=Date.now();
    try{
      const rows=key==='press'?(await press('',signal)).rows:combine(await rss(key,signal));
      if(!rows.length)throw Error('Empty channel');
      if(!signal.aborted){
        try{localStorage.setItem(cache,JSON.stringify({time:now,rows}));}catch{}
      }
      return {key,time:now,rows};
    }catch{
      try{
        const data=JSON.parse(localStorage.getItem(cache));
        if(Number.isSafeInteger(data?.time)&&data.time<=now&&now-data.time<7*day&&Array.isArray(data.rows)){
          const rows=combine(data.rows.slice(0,60));
          if(rows.length)return {key,time:data.time,rows,stale:true};
        }
      }catch{}
      return {key,rows:[],stale:true};
    }
  }));
  return {rows:combine(results.flatMap(r=>r.rows)),results};
}
