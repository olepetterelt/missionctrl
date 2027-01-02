import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {onRequestGet as space} from '../functions/space-data.js';
import {onRequestGet as publication} from '../functions/exploration-feed.js';
import {dailyFeature} from '../functions/nasa.js';
import {refreshMinutes,schedule} from '../artemis-live/schedule.js';

const names=['artemis','events','launches','launchHistory'];
const clock=Date.UTC(2027,0,2,8);
const data=(updatedAt,rows=[])=>({updatedAt,data:rows});
const request=feed=>new Request('https://missionctrl.no/space-data?feed='+feed);
test('one upstream launch snapshot preserves separate ages and rejected members',async t=>{
  const now=Date.now();
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({
    artemis:data(now),events:data(now-3*3600000),crew:data(now+300000),launches:data(now),
    launchHistory:data(now,[{name:'Artemis III',net:new Date(now-9000).toISOString()}])
  }));
  const response=await space({request:request('flightDesk')});
  const rows=await response.json();
  assert.equal(mock.mock.callCount(),1);
  assert.equal(rows.artemis.stale,false);
  assert.equal(rows.events.stale,true);
  assert.equal(rows.crew,null);
  assert.equal(rows.launches.recent.data.length,1);
  assert.match(response.headers.get('cache-control'),/max-age=60$/);
});
test('a broken almanac feed does not discard healthy observations',async t=>{
  t.mock.method(globalThis,'fetch',async url=>String(url).includes('showers.json')?Response.json({2027:[1]}):new Response(null,{status:503}));
  const response=await space({request:request('almanac')});
  const rows=await response.json();
  assert.deepEqual(rows.showers.data,{2027:[1]});
  assert.equal(rows.eclipses,null);
  assert.equal(rows.exoplanets,null);
  assert.equal(response.headers.get('cache-control'),'no-store');
});
test('publication groups preserve a working sibling and do not cache failed results',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async url=>String(url).includes('blogs')?new Response('<rss>Report</rss>'):new Response('bad'));
  const response=await publication({request:request('dispatches')});
  assert.deepEqual(await response.json(),{artemis:'<rss>Report</rss>',lunar:null});
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal((await publication({request:request('constructor')})).status,404);
  assert.equal(mock.mock.callCount(),2);
});
const script=readFileSync(new URL('../space-data.js',import.meta.url),'utf8');
function browser(payloads){
  const requests=[],timers=[],window={};
  let now=clock;
  runInNewContext(script,{window,AbortSignal,document:{body:{dataset:{page:'artemis-live'}},addEventListener(){}},
    Date:class extends Date{static now(){return now;}},
    fetch:async url=>{requests.push(url);return Response.json(payloads.shift());},
    setTimeout(fn,delay){timers.push({fn,delay});},clearTimeout(){}});
  return {api:window.spaceData,requests,timers,async tick(){const timer=timers.shift();now+=timer.delay;await timer.fn();}};
}
test('a room refresh uses one timer and one request with a faster cadence near a test',async()=>{
  const sample=t=>Object.fromEntries(names.map(n=>[n,data(t,n==='artemis'?[{
    name:'Artemis III',net:'2027-06-30T00:00:00Z',status:{id:1}}]:[])]));
  const next=sample(clock+900000);
  next.events.data.push({name:'Artemis III test',date:new Date(clock+3600000).toISOString(),precision:'Minute'});
  const b=browser([sample(clock),next]);
  const frames=[];
  b.api.watch(names,(rows,now)=>refreshMinutes(schedule(rows,now),now),v=>frames.push(v));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(b.timers.length,1);
  assert.equal(b.timers[0].delay,900000);
  await b.tick();
  assert.equal(b.timers[0].delay,300000);
  assert.equal(frames.length,2);
  assert.deepEqual(b.requests,Array(2).fill('/space-data?feed=flightDesk'));
  assert.equal(refreshMinutes({launch:{row:{status:{id:5}}}},clock),5);
  assert.equal(refreshMinutes({launch:{row:{net:new Date(clock+90000).toISOString()}}},clock),5);
});
test('missing launch group member falls back to only that endpoint, news reads share a pair',async()=>{
  const batch=Object.fromEntries(names.map(n=>[n,data(clock)]));
  delete batch.events;
  const b=browser([batch,data(clock),{artemis:'A',lunar:'B'}]);
  let frame;
  b.api.watch(names,5,v=>frame=v);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(frame.events.updatedAt,clock);
  assert.equal(await b.api.publication('artemis'),'A');
  assert.equal(await b.api.publication('lunar'),'B');
  assert.deepEqual(b.requests,['/space-data?feed=flightDesk','/space-data?feed=events','/exploration-feed?feed=dispatches']);
});
test('NASA rollover photos accept Date: and never link to yesterday in the explanation',()=>{
  const item=dailyFeature(`<div class="media-detail-hero__media margin-bottom-6">
    <img src="https://assets.science.nasa.gov/primary.jpg"><img src="https://assets.science.nasa.gov/annotation.jpg">
    <h2>Galaxies</h2><p class="media-detail-hero__description"><a href="https://science.nasa.gov/image-article/apod-yesterday/">More</a></p>
    <table><th>Date:</th><td>January 2, 2027</td><th>Credit:</th><td>NASA</td></table>`);
  assert.equal(item.article,'https://science.nasa.gov/apod/?date=270102');
  assert.equal(item.copyright,'NASA');
  assert.ok(item.url.endsWith('primary.jpg'));
});
test('station cache expiry respects remaining life and failed refreshes',async t=>{
  let age=0;
  const now=Date.now();
  t.mock.method(Date,'now',()=>now);
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:503}));
  const old=globalThis.caches;
  globalThis.caches={default:{match:async key=>key.url.includes('cooldown')?null:Response.json(data(now-age))}};
  try{
    for(const [elapsed,expected] of [[0,900],[10800000-45000,45],[10800000,0]]){
      age=elapsed;
      const result=await space({request:request('stations')});
      assert.equal(result.headers.get('cache-control'),expected?'public, max-age='+expected:'no-store');
      if(!expected)assert.equal((await result.json()).stale,true);
    }
  }finally{
    if(old===undefined)delete globalThis.caches;
    else globalThis.caches=old;
  }
});
