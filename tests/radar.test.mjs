import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readVectors,onRequestGet} from '../functions/radar-data.js';
import {position,measure,end,step,fleet} from '../radar/math.js';

test('JPL vectors require the correct identity, center, frame, epoch and units',()=>{
 const raw=`Target body name: Voyager 1 (spacecraft) (-31)
Center body name: Sun (10)
Output units    : KM-S
Output type     : GEOMETRIC cartesian states
Reference frame : Ecliptic of J2000.0
JDTDB
$$SOE
2461407.500000000, date, -1.1E+03, 2.8, 5,
$$EOE`;
 const start=Date.UTC(2027,0,2);
 assert.deepEqual(readVectors(raw,-31,start,1),{id:-31,start:start-69184,xyz:[[-1100,3,5]]});
 for(const bad of ['(-31)','Sun (10)','KM-S','J2000.0','2461407','2.8','$$EOE']){
   assert.throws(()=>readVectors(raw.replace(bad,'bad'),-31,start,1));
 }
});
test('no extrapolation or target injection',async()=>{
 const table={start:0,xyz:[[0,0,0],[2,2,2],[4,4,4],[6,6,6]]};
 for(const t of [-1,NaN,step*3+1])assert.equal(position(table,t),null);
 assert.deepEqual(position(table,step*1.5),[3,3,3]);
 assert.deepEqual(position(table,end(table)),[6,6,6]);
 const bad=await onRequestGet({request:new Request('https://example.org/radar-data?id=-236')});
 assert.equal(bad.status,400);
});
test('range uses all three components and correct light speed',()=>{
 const earth={start:0,xyz:[[0,0,0],[0,0,0]]};
 const table={start:0,xyz:[[0,0,299792.458],[0,0,299792.458+step/1000]]};
 const {delay,rate}=measure(table,earth,0);
 assert.equal(delay,1);assert.equal(rate,1);
});
test('saved set spans all seven missions and agrees with sampled Voyager 1 JPL signal time',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../radar/snapshot.json',import.meta.url)));
 for(const [id] of fleet){
   assert.equal(data[id].xyz.length,601);
   assert.equal(data[id].start,data[399].start);
   assert.ok(measure(data[id],data[399],end(data[id])).delay>0);
 }
 // 2027-01-02 07 UTC. Geometric ranges omit retarded-time corrections.
 const voyager=measure(data[-31],data[399],Date.UTC(2027,0,2,7));
 assert.ok(Math.abs(voyager.delay-86602.24)<10);
});
