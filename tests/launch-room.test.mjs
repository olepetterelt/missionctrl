import test from 'node:test';
import assert from 'node:assert/strict';
import {youtube,remaining,schedule,retainWebcasts} from '../artemis-live/schedule.js';
import {observation,onRequestGet} from '../functions/pad-weather.js';
import {collectLaunchLibraryFeed} from '../functions/space-data.js';
const now=Date.UTC(2027,0,6,11,55);
const start=now+300000;
const webcast='https://www.youtube.com/watch?v=abc-123_456';
const event={name:'Artemis III Wet Dress Rehearsal',precision:'Minute',date:new Date(start).toISOString(),webcast};
const launch={name:'SLS Block 1 | Artemis III',net:new Date(start).toISOString(),net_precision:{name:'Minute'},status:{id:1}};
const feed=(...data)=>({data,updatedAt:now});
test('only supported video URLs resolve to an embed code',()=>{
  for(const link of [webcast,'https://youtu.be/abc-123_456?t=8','https://youtube.com/live/abc-123_456']){
    assert.equal(youtube(link),'abc-123_456');
  }
  for(const url of ['http://youtu.be/abc-123_456','https://youtube.com@evil.test/watch?v=abc-123_456',
    'https://youtu.be/abcdefghi/j','https://youtube.com.evil.test/watch?v=abc-123_456','javascript:alert(1)','',null]){
    assert.equal(youtube(url),null);
  }
});
test('do not count to placeholders, stale or held dates, other missions or elapsed targets',()=>{
  const {clock}=schedule({artemis:feed(launch)},now);
  assert.equal(clock.launch,true);
  assert.equal(remaining(clock.time-now),'00:05:00');
  assert.equal(remaining(86400100),'1d 00:00:01');
  assert.equal(remaining(-500),'00:00:00');
  for(const data of [feed({...launch,name:'Artemis IV'}),feed({...launch,net_precision:{name:'Month'}}),
    {...feed(launch),stale:true},{...feed(launch),updatedAt:now-7200001},feed({...launch,status:{id:5}}),null]){
    assert.equal(schedule({artemis:data},now).clock,null);
  }
  assert.equal(schedule({artemis:feed(launch)},start).clock,null);
  assert.equal(schedule({artemis:feed(launch),launches:{...feed({...launch,status:{id:5}}),updatedAt:now+10}},now+10).clock,null);
});
test('test coverage has a separate clock and only the matching webcast survives rollover',()=>{
  const future={...launch,net:'2027-06-30T00:00:00Z',net_precision:{name:'Month'}};
  const events=feed(event,{...event,name:'Artemis IV'});
  const {streams,clock}=schedule({events,artemis:feed(future)},now);
  assert.equal(streams.length,1);
  assert.equal(clock.label,'Tanking test coverage');
  const later={updatedAt:start+1000,data:[]};
  later.recent=retainWebcasts(events,later);
  const after=schedule({events:later},start+1000);
  assert.equal(after.streams[0].code,'abc-123_456');
  assert.equal(after.clock,null);
  assert.deepEqual(retainWebcasts(later,{...later,updatedAt:start+86400000}),[]);
  assert.deepEqual(retainWebcasts(events,{...later,data:[{...event,date:'2027-01-08T00:00:00Z'}]}),[]);
});
test('Artemis requests detailed launches and can recover video from a matching history entry',async t=>{
  t.mock.method(globalThis,'fetch',async url=>{
    assert.match(url,/mode=detailed&search=Artemis/);
    return Response.json({results:[{...launch,vid_urls:[{url:webcast}]}]});
  });
  const {data}=await collectLaunchLibraryFeed('artemis');
  const info=schedule({artemis:feed(launch),launchHistory:feed(data[0])},start+1000);
  assert.equal(info.streams[0].code,'abc-123_456');
  assert.equal(info.clock,null);
});
test('airfield reports prefer Kennedy, handle calm, stale, malformed and missing values',()=>{
  const station={icaoId:'KTTS',obsTime:now/1000,temp:0,wspd:0,wdir:0,visib:'10+',wgst:-1};
  const cape={...station,icaoId:'KXMR',wdir:'VRB',wspd:7};
  const r=observation([cape,station],now);
  assert.equal(r.station,'KTTS');
  assert.equal(r.temperature,0);
  assert.equal(r.gust,null);
  assert.equal(r.dew,null);
  assert.equal(r.visibility,'10+');
  assert.equal(observation([{...station,obsTime:now/1000-5500},cape],now).heading,'VRB');
  assert.equal(observation([station],now+21600001),null);
  assert.equal(observation([station],now-70000),null);
  assert.equal(observation([null,{...station,icaoId:'XXXX'}],now),null);
});
test('the station endpoint fixes the upstream, omits caller headers and reports outages',async t=>{
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.equal(url,'https://aviationweather.gov/api/data/metar?ids=KTTS,KXMR&format=json');
    assert.ok(!opts.headers.Cookie);
    return new Response('',{status:429});
  });
  const result=await onRequestGet({request:new Request('https://missionctrl.no/pad-weather?ids=ZZZZ',{headers:{Cookie:'example=1'}})});
  assert.equal(result.status,503);
});

import {advisory,logRows,sequenceParts,partList} from '../artemis-live/operations.js';
test('holds, target passage and old snapshots do not imply liftoff',()=>{
  const held=schedule({launches:feed({...launch,status:{id:5}})},now);
  assert.match(advisory(held,now),/on hold/);
  assert.match(advisory(schedule({launches:feed(launch)},start),start),/passed/);
  assert.match(advisory(schedule({launches:{...feed(launch),stale:true}},now),now),/Saved/);
  assert.ok(sequenceParts.every(i=>i>=2&&i<partList.length));
});
test('log distinguishes scheduled events from unique published NASA dispatches',()=>{
  const post={href:'https://www.nasa.gov/missions/artemis/',date:now-100,title:'Dispatch'};
  const rows=logRows([post,post,{...post,href:'https://other.example/test'}],feed(event),now);
  assert.deepEqual(rows.map(r=>r.source),['Scheduled','NASA']);
  assert.deepEqual(logRows([],{...feed(event),stale:true},now),[]);
  const current=schedule({events:{...feed({...event,date:new Date(start+3600000).toISOString()}),recent:[event]}},start);
  assert.equal(current.clock,null);
  assert.equal(current.recent.row.name,event.name);
});
