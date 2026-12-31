import test from 'node:test';
import assert from 'node:assert/strict';
import {combine,normalize,filter,endpoint} from '../news/stories.js';
import {latest,press} from '../news/feeds.js';

const now=Date.UTC(2026,11,30);
const story={title:'Mission report on a changing season',time:now,source:'NASA',url:'https://example.org/article'};
test('topics use word boundaries and multiple topics can match one article',()=>{
  assert.deepEqual(normalize(story,now).tags,[]);
  const item=normalize({...story,title:'Falcon Heavy rocket launches a Mars mission'},now);
  assert.deepEqual(item.tags,['Mars','SpaceX','Launches']);
  const station=normalize({...story,url:'https://example.org/b',title:'International Space Station celebrates an anniversary'},now);
  assert.deepEqual(filter([item,station],{query:'iss'}),[station]);
  assert.deepEqual(filter([station,item],{query:'Mars FaLcOn',source:'NASA',topic:'SpaceX'}),[item]);
  assert.deepEqual(filter([item],{source:'ESA'}),[]);
});
test('rejects unsafe URLs, bad metadata and future stories, combines feed duplicates',()=>{
  for(const url of ['javascript:alert(1)','invalid','https://user:pass@example.org','data:text/html,hi']){
    assert.equal(normalize({...story,url},now),null);
  }
  assert.deepEqual(combine([null,{...story,title:''},{...story,time:NaN},{...story,time:now+120000}],now),[]);
  const merged=combine([{...story,url:story.url+'?utm_source=example&fbclid=hash'},
    {...story,summary:'The launch',source:'NASA Artemis'}],now);
  assert.equal(merged.length,1);
  assert.equal(merged[0].source,'NASA Artemis');
  assert.equal(merged[0].summary,'The launch');
  assert.ok(merged[0].tags.includes('Artemis'));
});
test('archive filters include the start of a UTC day and exclude the next midnight',async({mock})=>{
  const url=new URL(endpoint('2024-02-29',60));
  assert.equal(url.searchParams.get('published_at_lt'),'2024-03-01T00:00:00Z');
  assert.equal(url.searchParams.get('offset'),'60');
  assert.throws(()=>endpoint('2025-02-29'));
  mock.method(globalThis,'fetch',async()=>Response.json({results:[-1,0,86399999,86400000].map((ms,i)=>({
    title:'Article '+i,news_site:'ESA',url:'https://example.org/'+i,published_at:new Date(now+ms).toISOString()
  })),next:'https://unrelated.invalid'}));
  const result=await press('2026-12-30',new AbortController().signal);
  assert.equal(result.next,4);
  assert.deepEqual(result.rows.map(r=>r.time),[now+86399999,now]);
});
test('outages use validated per-feed snapshots for at most seven days',async({mock})=>{
  mock.method(globalThis,'fetch',async()=>{throw Error('offline');});
  const cache={
    'mc.news.feed.esa':{time:Date.now()-86400000,rows:[story]},
    'mc.news.feed.press':{time:Date.now()-8*86400000,rows:[{...story,url:'https://example.org/b'}]},
    'mc.news.feed.lunar':{time:Date.now(),rows:[{...story,url:'javascript:alert(1)'}]}
  };
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>JSON.stringify(cache[k])}});
  try{
    const {rows,results}=await latest(new AbortController().signal);
    assert.equal(rows.length,1);
    assert.equal(rows[0].url,story.url);
    assert.ok(results.every(r=>r.stale));
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  }
});
