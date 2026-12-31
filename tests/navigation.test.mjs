import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { byName } from '../astronauts/model.js';
import { readFileSync } from 'node:fs';
import { delayAt, duration, pointing, bitrate } from '../deep-space/metrics.js';

test('DSN light time only interpolates inside the reported hour',()=>{
  const observation={start:1000,seconds:[10,14]};
  assert.equal(delayAt(observation,1801000),12);
  assert.equal(delayAt(observation,999),null);
  assert.equal(delayAt(observation,3601001),null);
  assert.equal(delayAt({start:0,seconds:[1,-1]},10),null);
  assert.equal(duration(86597),'24 h 3 m 17 s');
  assert.equal(bitrate(28040000),'28.04 Mbps');
  assert.equal(bitrate(0),'—');
});
test('antenna sky plot places north above center and east to the right',()=>{
  assert.deepEqual(pointing(0,0),[0,-1]);
  const east=pointing(90,45);
  assert.ok(Math.abs(east[0]-.5)<1e-12&&Math.abs(east[1])<1e-12);
  assert.equal(Math.hypot(...pointing(315,90)),0);
});
test('orbit path and marker share the same ellipse without extra rotations',()=>{
  const ctx={window:{}};
  vm.runInNewContext(readFileSync('sky-math.js','utf8'),ctx);
  const {heliocentric}=ctx.window.skyMath;
  const jd=2451545;
  const peri=heliocentric(jd,'Mercury',0);
  const aph=heliocentric(jd,'Mercury',Math.PI);
  const radius=p=>Math.hypot(p.x,p.y,p.z);
  assert.ok(Math.abs(radius(peri)-.3075)<.0001);
  assert.ok(Math.abs(radius(aph)-.4667)<.0001);
  const earth=heliocentric(jd,'Earth');
  assert.ok(Math.abs(radius(earth)-.9833)<.0001);
  const point=heliocentric(jd,'Earth',(100.46457166-102.93768193)*Math.PI/180);
  assert.ok(Math.hypot(point.x-earth.x,point.y-earth.y,point.z-earth.z)<1e-8);
});
test('profile links refer to catalog records and include Artemis III and Chang’e 7',()=>{
  const list=JSON.parse(readFileSync('labs/profiles.json','utf8'));
  for(const [page,name] of list) {
    const html=readFileSync(page+'/index.html','utf8');
    if(page==='astronauts'){
      assert.equal(byName(name)?.name,name);
      assert.match(html,/src="\/astronauts\/directory.js"/);
      assert.match(readFileSync('astronauts/directory.js','utf8'),/byName\(params.get\('item'\)\)/);
      continue;
    }
    assert.ok(html.includes(name));
    assert.ok(html.includes('requestedProfile'));
  }
  for(const name of ['Artemis III',"Chang'e 7"])assert.ok(list.some(row=>row[1]===name));
});
