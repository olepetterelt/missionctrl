import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { flights, outcomes, subset } from '../starship/log.js';

test('integrated flight history retains chronological stage and source records',()=>{
  for(const [i,f] of flights.entries()){
    assert.equal(f.id,i+1);
    assert.ok(f.summary && f.title && f.booster && f.ship);
    assert.ok(outcomes[f.lower] && outcomes[f.upper]);
    assert.ok(Number.isFinite(Date.parse(f.start)));
    assert.equal(new URL(f.catalog).hostname,'ll.thespacedevs.com');
    if(i)assert.ok(f.gap>0);
    else assert.equal(f.gap,null);
  }
  assert.equal(flights[15].lower,'return');
  assert.equal(flights[15].upper,'return');
  assert.equal(flights[14].lower,'divert');
  assert.equal(flights[14].upper,'return');
});
test('reflight pairs compare the same hardware and retain unfiltered gaps',()=>{
  assert.deepEqual(subset('reuse').map(f=>[f.id,f.prior]),[[9,7],[11,8]]);
  for(const f of subset('reuse'))assert.equal(f.booster,flights[f.prior-1].booster);
  assert.equal(Math.round(subset('reuse')[0].gap),82);
  assert.deepEqual(subset('orbit').map(f=>f.id),[14,15,16]);
  assert.deepEqual(subset('2026').map(f=>f.id),[12,13,14,15,16]);
  assert.ok(subset('return').some(f=>f.id===7));
  assert.ok(subset('loss').some(f=>f.id===7));
});
test('historic events have unique date links and agree with flight dates',()=>{
  const source=readFileSync('timeline/index.html','utf8');
  const events=vm.runInNewContext(source.slice(source.indexOf('const EVENTS'),source.indexOf('const ERAS'))+'\nEVENTS');
  const dates=new Set();
  for(const event of events){
    assert.ok(!dates.has(event.date));
    dates.add(event.date);
    assert.equal(new Date(event.date).toISOString().slice(0,10),event.date);
    if(event.link?.[1].startsWith('/starship/')){
      const id=new URL(event.link[1],'https://missionctrl.no').searchParams.get('flight');
      assert.equal(flights[id-1].start.slice(0,10),event.date);
    }
  }
  assert.ok(dates.has('2026-04-06')&&dates.has('2026-12-28'));
});
