import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {arrival,chosen,defaults,flybys,nextPlan,nextSaved} from '../labs/watch.js';
import {scales,alertText,kpSamples,intervals,observations,hour,minute} from '../space-weather/data.js';
import {nearestSample,csv,history,rangeFor,bulletins} from '../space-weather/series.js';

const now=Date.UTC(2027,0,1,0,4);
test('monitors support a hidden strip, preserve order and reject corrupted configurations',()=>{
  assert.deepEqual(chosen([]),[]);
  assert.deepEqual(chosen(['crew','webb','artemis']),['crew','webb','artemis']);
  for(const bad of [null,{},['voyager','voyager'],['toString'],['unknown'],[...defaults,'crew']])assert.deepEqual(chosen(bad),defaults);
  assert.equal(arrival(86400000+61001),'1d 00:01:02');
  assert.equal(arrival(-1),'00:00:00');
});
test('dashboard selects imminent flybys, saved launches and planned observations',()=>{
  const names=['b','a','past'];
  const events=[2,1,-1].map((hrs,i)=>({name:names[i],distance:.02,julianDate:2440587.5+(now+hrs*hour)/86400000}));
  assert.deepEqual(flybys(events,now).map(row=>row.name),['a','b']);
  const records=[{target:'Mars',time:now-1,status:'Planned'},{target:'Moon',time:now+20,status:'Planned'},{target:'Sun',time:now+10,status:'Observed'}];
  assert.equal(nextPlan(records,now).target,'Moon');
  const rows=['A','B','C'].map((id,i)=>({id,net:new Date(now+hour+i*minute).toISOString()}));
  rows[0].status={abbrev:'Success'};
  assert.equal(nextSaved([['A',{}],['C',{}]],rows,now).id,'C');
});
test('NOAA alert requires a current, nonzero storm report and honors zero probabilities',()=>{
  const current={DateStamp:'2027-01-01',TimeStamp:'00:00:00',G:{Scale:'0'},R:{Scale:'1'},S:{Scale:null}};
  const data=scales({0:current,1:{...current,R:{MinorProb:'0',MajorProb:null}}});
  assert.equal(data[0].S,null);
  assert.equal(data[1].minor,0);
  assert.equal(data[1].major,null);
  assert.match(alertText(data[0],now),/Radio blackouts R1/);
  for(const t of [now+hour,now-hour])assert.equal(alertText(data[0],t),'');
  assert.equal(alertText({...data[0],R:0},now),'');
  assert.throws(()=>scales({0:{...current,G:{Scale:'9'},R:{Scale:' '}}}));
});
test('solar wind excludes inactive sensors, nulls, negative density and future times',()=>{
  const active={active:true,time_tag:'2027-01-01T00:00:00',bz_gsm:-8.3,proton_density:0};
  const rows=[{...active,active:false},{...active,bz_gsm:null,proton_density:-2},{...active,time_tag:'2027-01-01T00:30:00'},active];
  assert.deepEqual(observations(rows,'bz',now).map(p=>p.value),[-8.3]);
  assert.deepEqual(observations(rows,'density',now).map(p=>p.value),[0]);
  const kp=kpSamples([{time_tag:active.time_tag,estimated_kp:4.67,kp_index:5},{time_tag:active.time_tag,kp_index:null}],now);
  assert.equal(kp.length,1);assert.equal(kp[0].value,4.67);
});
test('historical and forecast windows meet at midnight and keep reported and predicted values distinct',()=>{
  assert.equal(rangeFor('past',now).end,rangeFor('future',now).start);
  assert.equal(rangeFor('future',now).end,Date.UTC(2027,0,4));
  const data=intervals([{time_tag:'2027-01-01T03:00:00',observed:'predicted',kp:3},
    {time_tag:'2027-01-01T00:00:00',observed:'estimated',kp:2},
    {time_tag:'2026-12-31T21:00:00',observed:'observed',kp:0},
    {time_tag:'2027-01-01T06:00:00',observed:'predicted',kp:null}]);
  assert.deepEqual(data.map(r=>r.kind),['observed','estimated','predicted']);
});
test('synchronized charts and CSV preserve gaps between independent instruments',()=>{
  const series=history([{active:true,proton_speed:450,time_tag:'2027-01-01T00:00:00'}],
    [{active:true,bz_gsm:-4.5,bt:6,time_tag:'2027-01-01T00:03:00'}],now-hour,now);
  assert.equal(nearestSample(series[0].points,now),null);
  assert.equal(nearestSample(series[2].points,now).value,-4.5);
  const text=csv(series);
  assert.match(text,/00:00:00.000Z,450,,,\r\n/);
  assert.match(text,/00:03:00.000Z,,,-4.5,6\r\n/);
});
test('bulletins are sorted by issue time and future reports are excluded',()=>{
  const message='Code: Kp\nEXTENDED WARNING: Geomagnetic K-index';
  const rows=bulletins(['2026-12-31 22:00:00','2027-01-01 00:01:00','2027-01-02 00:01:00'].map(issue_datetime=>({issue_datetime,message})),now);
  assert.equal(rows.length,2);assert.equal(rows[0].type,'warning');assert.ok(rows[0].time>rows[1].time);
});
test('coarse launch dates stop at midnight UTC on the next day, month, quarter or year',()=>{
  const ctx={window:{},Date:class extends Date {static now(){return now;}}};
  vm.runInNewContext(readFileSync('space-data.js','utf8'),ctx);
  const {eventDate,eventUpcoming}=ctx.window.spaceData;
  for(const precision of ['Day','Month','Quarter 4','Year'])assert.equal(eventUpcoming({date:'2026-12-31T23:55:00Z',precision}),false);
  assert.equal(eventUpcoming({date:'2027-03-31T00:00:00Z',precision:'Quarter 1'}),true);
  assert.equal(eventDate('bad date','Minute'),'Date to be confirmed');
});
