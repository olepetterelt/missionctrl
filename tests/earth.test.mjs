import test from 'node:test';
import assert from 'node:assert/strict';
import {observations,eonetUrl} from '../earth/reports.js';
import {onRequestGet} from '../functions/earth-data.js';
import {whiten} from '../earth/cloud.js';

test('USGS filters dates, coordinates and unsafe source URLs',()=>{
  const now=Date.now();
  const quake=(x,time=now)=>({properties:{time,mag:4,url:'https://example.org/'},geometry:{type:'Point',coordinates:[x,0,17]}});
  const rows=observations('quake',{metadata:{generated:now},features:[quake(0),quake(181),quake(25,now-86400001)]},now);
  assert.equal(rows.length,1);
  assert.equal(rows[0].url,null);
  assert.equal(rows[0].depth,17);
});
test('EONET orders and validates recorded storm locations',()=>{
  const item=day=>({date:'2026-11-'+day,type:'Point',coordinates:[10,10]});
  const [row]=observations('storm',{events:[{categories:[{id:'severeStorms'}],geometry:[item(13),item(10),{...item(11),type:'Polygon'}]}]},Date.UTC(2026,11));
  assert.deepEqual(row.points.map(p=>p.time),[Date.UTC(2026,10,10),Date.UTC(2026,10,13)]);
});
test('cloud layer distinguishes zero and full cloud, suppresses missing data',()=>{
  const p=whiten([102,0,119,255,255,0,5,255,192,192,192,0]);
  assert.deepEqual([p[3],p[7],p[11]],[0,144,0]);
  assert.throws(()=>whiten([192,192,192,0]));
});
test('Earth endpoint restricts upstream to known sources, tiles and prior week',async()=>{
  for(const q of ['layer=constructor','layer=cloud&date=2001-10-01&tile=1','layer=cloud&date=2029-10-01&tile=5']){
    assert.equal((await onRequestGet({request:new Request('https://test/earth-data?'+q)})).status,400);
  }
});

test('NASA browser requests allow only named event categories',()=>{
  assert.throws(()=>eonetUrl('constructor'));
  assert.throws(()=>eonetUrl('storm&limit=1'));
  assert.equal(eonetUrl('fire'),'https://eonet.gsfc.nasa.gov/api/v3/events?category=wildfires&limit=60&status=all');
});
