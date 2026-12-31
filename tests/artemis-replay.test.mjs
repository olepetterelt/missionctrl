import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {missions,sample,position,axes,readings,state} from '../artemis-replay/track.js';

for(const [id,m] of Object.entries(missions)){
  const {rows,start}=JSON.parse(readFileSync(new URL('../artemis-replay/'+id.toLowerCase()+'.json',import.meta.url)));
  const last=rows.at(-1)[0];
  const bookmarks=Object.fromEntries(m.events.map(([name,time])=>[name,time]));
  test('Artemis '+id+' vectors are ordered, finite, in flight and cover all bookmarks',()=>{
    assert.ok(Date.parse(start)>Date.parse(m.launch));
    assert.ok(Date.parse(start)+last*60000<Date.parse(m.return));
    assert.equal(rows[0][0],0);
    assert.equal(last,bookmarks.end);
    assert.ok(m.events.every(([,time],i)=>time<=last&&(!i||time>m.events[i-1][1])));
    for(const [i,row] of rows.entries()){
      assert.equal(row.length,7);
      assert.ok(row.every(Number.isFinite));
      if(i)assert.ok(row[0]>rows[i-1][0]&&row[0]-rows[i-1][0]<=10);
      const {altitude,moon,earth}=readings(row);
      assert.ok(earth>6370&&altitude>0);
      if(i&&i<rows.length-1&&(moon<20000||earth<35000))assert.equal(rows[i+1][0]-row[0],1);
      assert.ok(position(row).every(Number.isFinite));
    }
  });
  test('Artemis '+id+' interpolates between uneven samples and stops at archive limits',()=>{
    assert.deepEqual(sample(rows,-2),rows[0]);
    assert.deepEqual(sample(rows,last+1),rows.at(-1));
    const i=rows.findIndex((row,j)=>j>0&&row[0]-rows[j-1][0]===10);
    const midway=rows[i].map((v,k)=>(v+rows[i-1][k])/2);
    assert.deepEqual(sample(rows,midway[0]),midway);
    const range=readings(sample(rows,bookmarks.range));
    assert.ok(Math.abs(range.earth-Math.max(...rows.map(r=>readings(r).earth)))<2);
    assert.ok(Math.abs(range.earth-(id==='I'?438586:413146))<4);
    assert.ok(Math.abs(range.delay-range.earth/299792.458)<1e-9);
  });
  for(const [name,t] of m.events.filter(e=>e[4])){
    test('Artemis '+id+' '+name+' flyby preserves lunar distance and direction at closest approach',()=>{
      const basis=axes(rows,t),point=sample(rows,t),{moon,altitude}=readings(point);
      assert.ok(Math.abs(altitude-(id==='I'?130:6545))<2);
      assert.ok(Math.abs(Math.hypot(...position(point,basis))-moon)<1e-6);
      for(const sign of [-1,1]){
        const r=sample(rows,t+sign*3);
        assert.ok(readings(r).moon>moon);
        assert.ok(sign*position(r,basis)[0]>0);
      }
      const q=new URLSearchParams({view:name,at:'-1'});
      const close=state(m,q);
      assert.equal(close.minute,t);
      assert.equal(close.end-close.start,240);
      q.set('at',t+10);
      assert.equal(state(m,q).minute,t+10);
    });
  }
  test('Artemis '+id+' restores shared events and ignores invalid choices',()=>{
    assert.equal(state(m,new URLSearchParams('event=start')).minute,0);
    assert.equal(state(m,new URLSearchParams('event=range')).minute,bookmarks.range);
    assert.equal(state(m,new URLSearchParams('view=invalid&at=Infinity')).minute,bookmarks.flyby);
  });
}
