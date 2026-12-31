import test from 'node:test';
import assert from 'node:assert/strict';
import {activities,downlinks,barHeight,selectActivity} from '../labs/activity.js';
import {onRequestGet} from '../functions/space-data.js';

const now=Date.UTC(2027,0,5,12),hour=3600000,day=24*hour;
const iso=ms=>new Date(now+ms).toISOString();
const feed=data=>({data,time:now});
const launch={name:'SLS Block 1 | Artemis III',net:iso(hour),net_precision:{name:'Minute'},status:{id:1,abbrev:'Go'}};
const event={name:'Artemis III Wet Dress Rehearsal',precision:'Minute',date:iso(day)};
const rx={key:'Madrid/DSS63/VGR1',site:'Madrid',name:'VGR1',rx:true,rate:20000};

test('only fresh, measured downlink rates drive the bars and antenna shortcut',()=>{
  const feeds=new Map([['dsn',{time:now,links:[{...rx,rate:NaN},{...rx,rx:false},rx,{...rx,rate:0}]}]]);
  assert.deepEqual(downlinks(feeds,now),[rx]);
  const [item]=activities(feeds,now);
  assert.match(item.text,/Voyager 1 → Madrid · 20 kbps/);
  const url=new URL(item.href,'https://missionctrl.no');
  assert.equal(url.searchParams.get('site'),'Madrid');
  assert.equal(url.searchParams.get('contact'),rx.key);
  assert.ok(barHeight(4e6)>barHeight(20000));
  assert.deepEqual(downlinks(feeds,now+180001),[]);
  feeds.get('dsn').stale=true;
  assert.deepEqual(activities(feeds,now),[]);
});
test('the console labels estimates, respects zero Kp and expires old stories',()=>{
  const feeds=new Map([
    ['position',{time:now,estimate:true,point:{lat:-24,lon:90,altitude:420}}],
    ['kp',{time:now,value:0}],['wind',{time:now,value:522,stale:true}],
    ['mars',{time:now-day,name:'Perseverance'}],['crew',{time:now+61000,data:[{}]}]
  ]);
  const items=activities(feeds,now);
  assert.deepEqual(items.map(i=>i.id),['iss','kp','mars']);
  assert.match(items[0].tag,/est/);
  assert.match(items[0].text,/24.0°S 90.0°E/);
  assert.match(items[1].text,/Kp 0.0/);
  assert.deepEqual(activities(feeds,now+2*day),[]);
});
test('Artemis launch target takes precedence over a storm and a ground event only at launch precision',()=>{
  const feeds=new Map([['kp',{time:now,value:7}],['events',feed([event])],['launches',feed([launch])]]);
  const [item]=activities(feeds,now);
  assert.equal(item.href,'/artemis-live/');
  assert.equal(item.text,'Launch target in 01:00:00');
  assert.equal(item.priority,3);
  feeds.set('launches',feed([{...launch,status:{id:5,abbrev:'Hold'}}]));
  assert.equal(activities(feeds,now)[0].text,'Launch on hold');
  feeds.set('launches',feed([{...launch,net_precision:{name:'Month'}}]));
  const [storm,practice]=activities(feeds,now);
  assert.equal(storm.id,'kp');
  assert.equal(practice.text,'Tanking test in 24 h');
  assert.equal(practice.priority,0);
  feeds.set('launches',feed([{...launch,name:'Artemis IV',id:'id/+A',net:iso(600000)}]));
  assert.equal(activities(feeds,now).find(i=>i.id==='launch').href,'/launches/?launch=id%2F%2BA');
  feeds.set('launches',{...feed([launch]),stale:true});
  feeds.delete('events');
  assert.deepEqual(activities(feeds,now).map(i=>i.id),['kp']);
  assert.deepEqual(activities(feeds,now+2*hour+1),[]);
});
test('no inferred liftoff after a target, and no promotion of expired event links',()=>{
  const feeds=new Map([['launches',feed([launch])]]);
  assert.match(activities(feeds,now+hour)[0].text,/Target passed/);
  const recent={...event,date:iso(-hour)};
  const events={...feed([event]),recent:[recent]};
  feeds.clear();
  feeds.set('events',events);
  assert.match(activities(feeds,now)[0].text,/Check coverage/);
  recent.date=iso(-2*day);
  assert.match(activities(feeds,now)[0].text,/in 24 h/);
});
test('recent Artemis status rides the same schedule request and retains its own freshness check',async t=>{
  const time=Date.now(),flight={...launch,net:new Date(time-hour).toISOString(),status:{id:6,name:'In Flight'}};
  const payload={data:[],updatedAt:time};
  const request=new Request('https://missionctrl.no/space-data?feed=launches');
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({
    launches:payload,launchHistory:{updatedAt:time-2000,data:[flight,{...flight,name:'Elsewhere'}]}
  }));
  const {recent}=await (await onRequestGet({request})).json();
  assert.equal(mock.mock.callCount(),1);
  assert.deepEqual(recent.data,[flight]);
  const feeds=new Map([['launches',{time,data:[],recent}]]);
  assert.equal(activities(feeds,time)[0].text,'Launch · In Flight');
  recent.updatedAt=time-3*hour;
  assert.deepEqual(activities(feeds,time),[]);
});
test('rotation respects a ten-second interval, hover, manual navigation, alerts and missing data',()=>{
  const ordinary=[{id:'dsn',priority:0},{id:'crew',priority:0}];
  const start=selectActivity(ordinary,null,now);
  assert.equal(selectActivity(ordinary,start,now+9999).id,'dsn');
  assert.equal(selectActivity(ordinary,start,now+10000).id,'crew');
  assert.equal(selectActivity(ordinary,start,now+10000,{hold:true}).id,'dsn');
  const alert=[{id:'artemis',priority:3},...ordinary];
  const pinned=selectActivity(alert,start,now+1);
  assert.equal(pinned.id,'artemis');
  assert.equal(selectActivity(alert,pinned,now+20000).id,'artemis');
  const manual=selectActivity(alert,pinned,now+5,{manual:true,hold:true});
  assert.equal(manual.id,'dsn');
  assert.equal(selectActivity(alert,manual,now+10005).id,'artemis');
  assert.equal(selectActivity([],manual,now+10006),null);
});
