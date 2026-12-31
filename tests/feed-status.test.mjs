import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {describe, sources, age} from '../labs/feed-state.js';
import {onRequestGet} from '../functions/space-data.js';

const start=Date.UTC(2026,11,31,12), minute=60000, hour=60*minute;
test('each dashboard source expires at its own measurement age',()=>{
  assert.equal(Object.keys(sources).length,9);
  for (const [id,[,,limit]] of Object.entries(sources)) {
    assert.equal(describe(id,undefined,start).kind,'Checking');
    assert.equal(describe(id,{},start).kind,'Unavailable');
    assert.equal(describe(id,{time:start+minute+1},start).kind,'Unavailable');
    assert.equal(describe(id,{time:start-limit},start).kind,'Current');
    assert.equal(describe(id,{time:start-limit-1},start).kind,'Last known');
    assert.equal(describe(id,{time:start,stale:true},start).kind,'Last known');
  }
  assert.equal(describe('position',{},start).limit,'90 s');
  assert.equal(age(2*hour),'2 h');
  assert.equal(age(73*hour),'3 d 1 h');
});
test('estimated ISS position is distinct from a current report and can expire',()=>{
  const estimate={time:start,estimate:true,source:'SGP4 model'};
  assert.equal(describe('position',estimate,start).kind,'Estimate');
  assert.equal(describe('position',estimate,start+90001).kind,'Last known');
  assert.equal(describe('position',{...estimate,time:NaN},start).kind,'Unavailable');
});
test('the edge and browser poll delayed launch snapshots on short cache lifetimes',async t=>{
  let delay=3*hour;
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    assert.match(String(url),/launch-library\.json$/);
    assert.equal(init.cf.cacheTtlByStatus['200'],300);
    return Response.json({launches:{updatedAt:Date.now()-delay,data:[]}});
  });
  const request=new Request('https://missionctrl.no/space-data?feed=launches');
  for(const [ms,stale,ttl] of [[3*hour,true,60],[hour,false,300]]){
    delay=ms;
    const response=await onRequestGet({request});
    assert.equal(response.headers.get('cache-control'),'public, max-age='+ttl);
    assert.equal((await response.json()).stale,stale);
  }
});

const client=readFileSync(new URL('../space-data.js',import.meta.url),'utf8');
async function watch(responses) {
  let now=start,timer,listener,calls=0;
  const document={hidden:false,addEventListener:(key,fn)=>{if(key==='visibilitychange')listener=fn;}};
  const window={dashboardFeeds:new Map()},renders=[];
  runInNewContext(client,{
    window,document,AbortSignal,
    Date:class extends Date{static now(){return now;}},
    setTimeout(fn,delay){timer={fn,delay};return 1;},
    clearTimeout(){timer=null;},
    fetch:()=>{
      const offset=responses[calls++];
      if(offset===null)throw Error('offline');
      return Promise.resolve(Response.json({data:[],updatedAt:now-offset,stale:false}));
    }
  });
  window.spaceData.watch('launches',180,value=>renders.push(value));
  await new Promise(resolve=>setImmediate(resolve));
  return {renders,get timer(){return timer;},get calls(){return calls;},
    visible(visible,elapsed=0){now+=elapsed;document.hidden=!visible;listener();},
    async tick(){now+=timer.delay;await timer.fn();},status:()=>window.dashboardFeeds.get('launches')};
}
test('a first-load failure recovers early, with no retries while hidden',async()=>{
  const w=await watch([null,0]);
  assert.deepEqual(w.renders,[null]);
  assert.equal(w.timer.delay,15*minute);
  w.visible(false);
  assert.equal(w.timer,null);
  w.visible(true,20*minute);
  assert.equal(w.timer.delay,0);
  await w.tick();
  assert.equal(w.status().stale,false);
  assert.equal(w.calls,2);
  assert.equal(w.timer.delay,2*hour+1);
  w.visible(false);
  w.visible(true,minute);
  assert.equal(w.timer.delay,119*minute+1);
});
test('stored observations survive outages and old upstream results cannot rewind them',async()=>{
  const w=await watch([3*hour,null,5*hour,0]);
  assert.equal(w.status().stale,true);
  await w.tick();
  await w.tick();
  assert.equal(w.status().time,start-3*hour);
  assert.equal(w.renders.length,1);
  await w.tick();
  assert.equal(w.status().stale,false);
  assert.equal(w.renders.length,2);
});
test('future and expired snapshots are rejected before they can be displayed',async()=>{
  for(const offset of [-2*minute,7*24*hour]){
    const w=await watch([offset]);
    assert.equal(w.status().time,undefined);
    assert.deepEqual(w.renders,[null]);
  }
});
test('two panels following the same schedule share a request and both refresh cached timestamps',async()=>{
  let calls=0;
  const renders=[];
  const cached={data:[],updatedAt:Date.now(),stale:false};
  const window={};
  runInNewContext(client,{
    window,document:{hidden:false,addEventListener(){}},AbortSignal,
    localStorage:{getItem:()=>JSON.stringify(cached),setItem(){}},
    setTimeout(){},clearTimeout(){},
    fetch:async()=>{calls++;return Response.json(cached);}
  });
  for (let i=0;i<2;i++)window.spaceData.watch('launches',15,value=>renders.push(value.stale));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls,1);
  assert.deepEqual(renders,[true,true,false,false]);
});
