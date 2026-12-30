import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { elevation, windowFor, validateArchive } from '../observing-calendar/windows.js';
import { upcoming, extent, ld, day } from '../near-earth-objects/distances.js';

const ctx={window:{}};
vm.runInNewContext(readFileSync('sky-math.js','utf8'),ctx);
const math=ctx.window.skyMath;
const tromsø={lat:69.65,lon:18.96},oslo={lat:59.91,lon:10.75};
const winter=Date.UTC(2026,11,30,12);
test('midnight Sun leaves no qualifying dark sky over Tromsø',()=>{
  const {states,best}=windowFor(Date.UTC(2026,5,21,12),tromsø,'Dark sky',math);
  assert.equal(best,null);
  assert.equal(states.length,144);
  assert.ok(states.every(s=>s==='day'));
});
test('planet viewing uses UTC and crosses the year boundary',()=>{
  const start=winter+day;
  const {states,best}=windowFor(start,oslo,'Jupiter',math);
  assert.ok(best.start>=start&&best.end<=start+day&&best.end>Date.UTC(2027,0,1));
  assert.ok(best.peak>=best.start&&best.peak<best.end);
  assert.equal(best.alt,elevation('Jupiter',best.peak,oslo,math).alt);
  for(let i=0;i<144;i++){
    const t=start+i*600000;
    assert.equal(states[i]==='open',elevation('Sun',t,oslo,math).alt< -6&&elevation('Jupiter',t,oslo,math).alt>=15);
  }
});
test('dark sky requires both astronomical night and a set Moon',()=>{
  const {states,best}=windowFor(winter,oslo,'Dark sky',math);
  assert.ok(best);
  for(let i=0;i<144;i++){
    const t=winter+i*600000;
    assert.equal(states[i]==='open',elevation('Sun',t,oslo,math).alt< -18&&elevation('Moon',t,oslo,math).alt<0);
  }
});
test('journal backups only accept valid entries and discard unknown fields',()=>{
  const item={id:'test-1',target:'Jupiter',notes:'',status:'Planned',time:winter};
  assert.deepEqual(validateArchive([{...item,x:true}]),[item]);
  for(const change of [{id:''},{target:' '},{time:Infinity},{time:Date.UTC(2100,0)},{notes:'x'.repeat(2501)},{status:'Unknown'}]){
    assert.throws(()=>validateArchive([item,{...item,...change}]));
  }
  assert.throws(()=>validateArchive({}));
  assert.throws(()=>validateArchive(Array(5001).fill(item)));
});
test('flybys use the current TDB offset and roll out of the seven-day period',()=>{
  const row={distance:.001,julianDate:2451545};
  const epoch=Date.UTC(2000,0,1,12)-69184;
  const rows=[row,{...row,julianDate:row.julianDate+7},{...row,distance:null},{...row,julianDate:null}];
  assert.deepEqual(upcoming(rows,epoch-1000).map(x=>x.when),[epoch]);
  assert.deepEqual(upcoming(rows,epoch).map(x=>x.when),[epoch+day*7]);
  assert.equal(upcoming(rows,epoch+day*8).length,0);
});
test('distance axis includes the lunar reference and the full uncertainty band',()=>{
  assert.equal(extent([{distance:.1/ld}]),1);
  assert.equal(extent([{distance:1.1/ld}]),1.5);
  assert.ok(extent([{distance:2/ld,maximumDistance:19/ld}])>=19);
});
