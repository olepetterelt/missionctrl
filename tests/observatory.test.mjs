import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {latest,imageList,nearest,xrayClass,utc} from '../solar-observatory/data.js';
import {nightPlan,satelliteLook} from '../night-window.js';
import {surface} from '../sphere.js';

test('NOAA epochs handle SUVI composite midpoints, coronagraphs and OVATION in UTC',()=>{
  const frames=imageList([
    {url:'/images/animations/suvi/primary/195/or_suvi-l2-ci195_g19_s20261230T181600Z_e20261230T182000Z_v1-0-2.png'},
    {url:'/images/animations/suvi/primary/195/or_suvi-l2-ci195_g19_s20261230T182000Z_e20261230T182400Z_v1-0-2.png'},
    {url:'https://example.com/frame.jpg',time_tag:'2026-12-30T18:22:00Z'}
  ],'195');
  assert.equal(frames.length,2);
  assert.equal(nearest(frames,Date.UTC(2026,11,30,18,22)).time,Date.UTC(2026,11,30,18,22));
  assert.equal(imageList([{url:'/images/animations/lasco-c2/20261230_1748_c2_512.jpg'}],'c2')[0].time,Date.UTC(2026,11,30,17,48));
  assert.equal(imageList([{url:'/images/animations/ovation/north/aurora_N_2026-12-30_1940.jpg',time_tag:'2026-12-30T19:40:00Z'}],'north')[0].time,Date.UTC(2026,11,30,19,40));
});

test('X-ray classes use the NOAA magnitude boundaries',()=>{
  assert.deepEqual([0,5e-9,1e-8,5.288e-7,1.264e-6,1e-5,1.2e-4,1.1e-3].map(xrayClass),
    ['—','<A1','A1.0','B5.2','C1.2','M1.0','X1.2','X11.0']);
});

test('solar wind ignores invalid and inactive samples regardless of feed order',()=>{
  const rows=[{time_tag:'2026-12-30T19:40:00',active:false,speed:700},{time_tag:'2026-12-30T19:39:00Z',speed:604},
    {time_tag:'2026-12-30T19:41:00Z',speed:null},{time_tag:'2026-12-30T19:30:00',speed:570}];
  for(const data of [rows,[...rows].reverse()])assert.equal(latest(data,r=>r.speed>0).speed,604);
  assert.equal(utc(rows[0].time_tag),Date.UTC(2026,11,30,19,40));
});

test('night planner excludes midnight sun and keeps moonless intervals inside darkness',()=>{
  const context={window:{}};
  vm.runInNewContext(readFileSync(new URL('../sky-math.js',import.meta.url),'utf8'),context);
  const math=context.window.skyMath;
  const summer=nightPlan(Date.UTC(2026,5,21),{lat:78,lon:15},math);
  assert.equal(summer.night,null);
  const winter=nightPlan(Date.UTC(2026,11,30,19),{lat:59,lon:5.6},math);
  assert.equal(winter.samples.length,144);
  assert.ok(winter.moonless.end>winter.moonless.start);
  assert.ok(winter.samples.filter(s=>s.time>=winter.moonless.start && s.time<winter.moonless.end).every(s=>s.sun< -12 && s.moon<0));
});

test('satellite marker is suppressed below the observer horizon',()=>{
  const lib={propagate:()=>({position:{}}),gstime:()=>0,eciToEcf:()=>({}),ecfToLookAngles:o=>({elevation:o.latitude})};
  assert.equal(satelliteLook({},new Date(),{lat:-10,lon:0},lib),null);
  assert.ok(satelliteLook({},new Date(),{lat:10,lon:0},lib).elevation>0);
});

test('aurora uses geographic cells across the date line and turns off independently',t=>{
  const original=globalThis.ImageData;
  globalThis.ImageData=class {constructor(size){this.data=new Uint8ClampedArray(4*size*size);}};
  t.after(()=>{if(original)globalThis.ImageData=original;else delete globalThis.ImageData;});
  const base={width:360,height:180,data:new Uint8ClampedArray(4*360*180)};
  const overlay=new Uint8ClampedArray(4*360*181);
  overlay.set([20,220,80,255],4*360*90);
  const color=(lon,aurora)=>surface(1,{lat:0,lon},{lat:0,lon:0},base,base,{aurora,overlay}).data[1];
  assert.equal(color(180,true),220);
  assert.equal(color(-180,true),220);
  assert.equal(color(0,true),color(180,false));
});
