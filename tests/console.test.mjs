import {test} from 'node:test';
import assert from 'node:assert/strict';
import {project,sample} from '../sphere.js';
import {lightTimes,onRequestGet} from '../functions/dsn.js';
import {record,signalChanges} from '../mission-events.js';
import {readBoard} from '../wallboards.js';

test('orthographic camera centers the target, hides the back and permits a satellite above the limb',()=>{
  const camera={lat:0,lon:0};
  assert.deepEqual(project(camera,camera),{x:0,y:0,visible:true});
  assert.equal(project({lat:0,lon:180},camera).visible,false);
  assert.equal(project({lat:0,lon:100},camera).visible,false);
  assert.equal(project({lat:0,lon:100,altitude:410},camera).visible,true);
  assert.ok(project({lat:70,lon:0},camera).y<0);
  const p=project({lat:52,lon:-120},{lat:52,lon:-120});
  assert.ok(p.visible && Math.hypot(p.x,p.y)<1e-9);
});

test('globe crosses the date line by the short path with no extrapolation',()=>{
  const a={lat:0,lon:179,time:0,speed:7,altitude:400};
  const b={lat:2,lon:-179,time:60000,speed:8,altitude:410};
  assert.deepEqual(sample([a,b],30000),{lat:1,lon:-180,time:30000,speed:7.5,altitude:405});
  assert.equal(sample([a,b],60001),null);
  assert.equal(sample([a,b],-1),null);
});

test('Horizons light time must match the requested target and be a pair of positive minutes',()=>{
  const data='Target body name: JWST (-170)\nDate, , , 1-way_down_LT,\n$$SOE\n t1, , , 0.095,\n t2, , , 0.096,\n$$EOE';
  assert.deepEqual(lightTimes(data,-170),[5.7,5.76]);
  assert.equal(lightTimes(data,-43),null);
  assert.equal(lightTimes(data.replace('0.096','n.a.'),-170),null);
  assert.equal(lightTimes('error',-170),null);
});

test('arbitrary Horizons targets are rejected before fetching data',async()=>{
  const response=await onRequestGet({request:new Request('https://example.org/dsn?id=123456')});
  assert.equal(response.status,400);
});

test('DSN log reports observed changes only, restarting after a gap',()=>{
  const link={site:'Canberra',name:'MRO',dish:'DSS34',key:'Canberra/DSS34/MRO'};
  const initial={time:1000,sites:['Canberra'],links:[link]};
  const next={...initial,time:46000,links:[]};
  assert.equal(signalChanges(null,initial)[0].message,'Canberra · MRO');
  assert.equal(signalChanges(initial,initial).length,0);
  assert.equal(signalChanges(next,initial).length,0);
  assert.match(signalChanges(initial,next)[0].message,/No longer active/);
  assert.match(signalChanges(next,{...initial,time:89000})[0].message,/Link active/);
  assert.match(signalChanges(initial,{...next,time:500000})[0].message,/No active links/);
});

test('mission log sorts and deduplicates observations, with bounded session memory',()=>{
  let list=[];
  for(let time=100;time>=0;time--)list=record(list,{time,source:'NOAA',message:'Kp 3'});
  assert.equal(list.length,100);
  assert.equal(list[0].time,100);
  assert.equal(list.at(-1).time,1);
  assert.equal(record(list,list[2]),list);
});

test('board defaults survive corrupted or unavailable storage and duplicate panels',()=>{
  const sample={id:25544,name:'My screen',globe:false,panels:['network','events']};
  assert.deepEqual(readBoard(0,{getItem:()=>JSON.stringify(sample)}),sample);
  for (const raw of ['{',null,JSON.stringify({...sample,panels:['events','events']})]) {
    assert.equal(readBoard(0,{getItem:()=>raw}).name,'Flight');
  }
  assert.equal(readBoard(1,undefined).name,'Network');
});

test('only mapped DSN targets reach Horizons and the new contacts return light times',async t=>{
  const {hasEphemeris}=await import('../deep-space/targets.js');
  const calls=[];
  t.mock.method(globalThis,'fetch',async input=>{
    const id=Number(new URL(input).searchParams.get('COMMAND').replaceAll("'",""));
    calls.push(id);
    return new Response('Target body name: Spacecraft ('+id+')\n1-way_down_LT\n$$SOE\n t1, , , 3,\n t2, , , 4,\n$$EOE');
  });
  for(const id of [-49,-62,-155,-176,0,-9999]){
    const res=await onRequestGet({request:new Request('https://missionctrl.no/dsn?id='+id)});
    assert.equal(res.ok,hasEphemeris(id));
    if(res.ok)assert.deepEqual((await res.json()).seconds,[180,240]);
  }
  assert.deepEqual(calls,[-49,-62,-155]);
});
