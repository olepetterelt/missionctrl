import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { distance, sites, unproject, radii } from '../atlas/sites.js';
import { project } from '../sphere.js';
import { calendar, timed, change } from '../launches/calendar.js';
import { sites as pads } from '../launches/sites.js';

test('surface picking reverses orthographic projection across the date line and near the pole',()=>{
  for(const [camera,target] of [
    [{lat:25,lon:176},{lat:1,lon:-178}],
    [{lat:-90,lon:0},{lat:-79,lon:90}],
    [{lat:42,lon:-16},{lat:35,lon:-8}]
  ]){
    const {x,y}=project(target,camera);
    const p=unproject(x,y,camera);
    assert.ok(Math.abs(p.lat-target.lat)<1e-8);
    assert.ok(Math.abs(p.lon-target.lon)<1e-8);
  }
  assert.equal(unproject(1,1,{lat:0,lon:0}),null);
});
test('atlas computes great-circle distances in kilometers',()=>{
  assert.ok(Math.abs(distance('moon',90,0,-90,0)-Math.PI*radii.moon)<1e-6);
  assert.equal(distance('mars',1,2,1,2),0);
  assert.ok(Math.abs(distance('mars',0,179,0,-179)-118.32)<.1);
});
test('rover archives start at the correct sites and end near verified NAIF fixes',()=>{
  for(const [name,minLength] of [['perseverance',2073],['curiosity',5120]]){
    const {rows,through}=JSON.parse(readFileSync('atlas/'+name+'.json','utf8'));
    assert.ok(rows.length>=minLength&&Number.isFinite(Date.parse(through)));
    const start=sites.mars.find(r=>r[0]===name).slice(3,5);
    assert.ok(distance('mars',...start,...rows[0])<.05);
    for(const p of rows)assert.ok(distance('mars',...start,...p)<150);
  }
});
const row={id:'abc-123',name:'Test, one; two\nEND:VEVENT',site:'Artemis · '.repeat(22),net:'2030-06-05T09:01:00Z',precision:'Minute',status:'Go'};
test('calendar respects source precision and rejects held and past targets',()=>{
  for(const extra of [{precision:'Month'},{precision:'Hour'},{status:'On Hold'},{status:'Delayed'},{id:null}]){
    assert.equal(calendar([{...row,...extra}],0),null);
  }
  assert.equal(calendar([row],Date.UTC(2031,0)),null);
  assert.equal(timed(row),true);
  assert.equal(change(row,row),'');
  assert.match(change(row,{...row,net:'2030-06-06T09:01:00Z'}),/Target changed/);
});
test('calendar exports use UTC, escaped text, stable ids and RFC line lengths',()=>{
  const text=calendar([row],0);
  assert.match(text,/DTSTART:20300605T090100Z/);
  assert.ok(text.includes('UID:abc-123@missionctrl.no'));
  assert.ok(text.includes('SUMMARY:Test\\, one\\; two\\nEND:VEVENT'));
  assert.equal(text.split('\r\nEND:VEVENT').length,2);
  assert.ok(text.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
});
test('launch locations have finite coordinates and valid time zones',()=>{
  assert.ok(pads.size>40);
  for(const [lat,lon,zone] of pads.values()){
    assert.ok(Number.isFinite(lat)&&Math.abs(lat)<=90&&Number.isFinite(lon)&&Math.abs(lon)<=180);
    assert.ok(new Intl.DateTimeFormat('en-GB',{timeZone:zone}).format(0));
  }
});
