import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orbit, worlds, fromQuery, presets } from '../orbit-lab/physics.js';

test('Earth and lunar examples match reference periods and speeds',()=>{
  const geo=orbit('Earth',35793,35793);
  assert.ok(Math.abs(geo.period-86164.09)<1);
  assert.ok(Math.abs(geo.state(0).speed-3.075)<.001);
  const leo=orbit('Earth',420,420);
  assert.ok(Math.abs(leo.period/60-92.824)<.01);
  const lunar=orbit('Moon',100,100);
  assert.ok(Math.abs(lunar.period/60-117.8)<.1);
  assert.ok(Math.abs(orbit('Earth',555,555).period-orbit('Earth',440,440).period-142)<1);
});

test('all presets cross their named altitudes and repeat at one orbital period',()=>{
  for(const [body,,low,high] of presets){
    const o=orbit(body,low,high);
    const near=o.state(0),far=o.state(.5);
    assert.ok(Math.abs(near.altitude-low)<1e-8);
    assert.ok(Math.abs(far.altitude-high)<1e-8);
    assert.deepEqual(near,o.state(1));
    assert.ok(Math.abs(near.speed/far.speed-(high+o.radius)/(low+o.radius))<1e-10);
  }
});

test('Kepler motion conserves specific energy and angular momentum at high eccentricity',()=>{
  for(const body of Object.keys(worlds)){
    const o=orbit(body,1,100000);
    const energy=-o.mu/(2*o.a);
    const momentum=Math.sqrt(o.mu*o.a*(1-o.e**2));
    for(let i=0;i<=100;i++){
      const {x,y,vx,vy,altitude,speed}=o.state(i/100);
      const r=Math.hypot(x,y);
      assert.ok(Math.abs(r-o.radius-altitude)<1e-7);
      assert.ok(Math.abs(speed**2/2-o.mu/r-energy)<1e-8);
      assert.ok(Math.abs((x*vy-y*vx)/momentum-1)<1e-9);
    }
  }
});

test('invalid orbit controls are rejected and malformed links open a valid model',()=>{
  for(const tuple of [['Earth',500,400],['Earth',0,1],['Moon',1,100001],['Sun',100,200],['Earth',NaN,400],['Mars',10.5,20]]){
    assert.throws(()=>orbit(...tuple),RangeError);
  }
  const m=fromQuery(new URLSearchParams('body=__proto__&low=NaN&high=0'));
  assert.equal(m.name,'Earth');
  assert.ok(Number.isFinite(m.period));
  assert.equal(fromQuery(new URLSearchParams('body=Moon')).low,100);
});
