import test from 'node:test';
import assert from 'node:assert/strict';
import {grid,outlook,bestWindow,hour} from '../observing-calendar/forecast.js';
import {extractForecast,onRequestGet} from '../functions/conditions.js';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const now=Date.UTC(2026,11,31,13);
const point={time:new Date(now+hour).toISOString(),data:{instant:{details:{cloud_area_fraction:0,air_temperature:-4,wind_speed:0}}}};
function payload(t=now){
  return {properties:{meta:{updated_at:new Date(t).toISOString(),units:{cloud_area_fraction:'%',air_temperature:'celsius',wind_speed:'m/s'}},timeseries:[point]}};
}
test('only a rounded location is included in a forecast query',async t=>{
  assert.equal(grid({lat:59.9123,lon:10.7989,name:'Private'}),'lat=59.9&lon=10.8');
  assert.equal(grid({lat:null,lon:0}),'');
  let request;
  t.mock.method(globalThis,'fetch',async (url,opt)=>{
    request={url,opt};
    const d=payload(Date.now());
    d.properties.timeseries[0]={...point,time:new Date(Math.ceil(Date.now()/hour)*hour).toISOString()};
    return Response.json(d);
  });
  const get=q=>onRequestGet({request:new Request('https://missionctrl.no/conditions?'+q,{headers:{Cookie:'example=1'}})});
  for(const v of ['lat=1','lat=0.0123&lon=1','lat=90.1&lon=0','lat=1&lon=181'])assert.equal((await get(v)).status,400);
  assert.equal(request,undefined);
  assert.equal((await get('lat=0&lon=-2.1&name=Secret')).status,200);
  assert.equal(request.url,'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=0.0&lon=-2.1');
  assert.ok(!request.opt.headers.Cookie);
});
test('forecast drops stale data and keeps zero distinct from missing precipitation',()=>{
  const d=payload();
  assert.equal(extractForecast(d,now).rows[0].rain,null);
  assert.equal(extractForecast(d,now).rows[0].cloud,0);
  assert.equal(extractForecast(payload(now-13*hour),now),null);
  d.properties.meta.units.cloud_area_fraction='unknown';
  assert.equal(extractForecast(d,now),null);
});
test('forecast recommendations respect cloud limits, rain, daylight and gaps',()=>{
  const slot=(i,cloud,rain=0)=>({time:now+i*hour,forecast:{cloud,rain},open:Array(6).fill(true)});
  const rows=[slot(0,25),slot(1,12,null),slot(2,70),slot(4,0),slot(5,3)];
  rows[4].open[4]=false;
  assert.deepEqual(bestWindow(rows,25,true),{start:now+4*hour,end:now+5*hour+2400000,peakCloud:3});
  assert.equal(bestWindow(rows,75,false).end,now+3*hour);
  assert.equal(bestWindow([slot(0,0,null)],10,true),undefined);
});
test('48-hour outlook crosses the year boundary without inventing forecast data',()=>{
  const ctx={window:{}};
  vm.runInNewContext(readFileSync('sky-math.js','utf8'),ctx);
  const rows=outlook([],now+1,{lat:59,lon:10},'Dark sky',ctx.window.skyMath);
  assert.equal(rows.length,48);
  assert.equal(rows[0].time,now+hour);
  assert.equal(rows.at(-1).time,now+48*hour);
  assert.equal(bestWindow(rows,100,false),undefined);
});
