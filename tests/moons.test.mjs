import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog} from '../moons/catalog.js';
import {system,day,project,parents,selection} from '../moons/model.js';
import {notes} from '../moons/highlights.js';
import {worlds} from '../orbit-lab/physics.js';

const moons=parents.flatMap(system);
const length=p=>Math.hypot(p.x,p.y,p.z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
test('all 21 moons have distinct search routes, science highlights and physical orbits',()=>{
  const search=readFileSync('labs/find.js','utf8');
  assert.equal(parents.length,6);
  assert.equal(catalog.length,21);
  assert.equal(new Set(moons.map(m=>m.name)).size,21);
  for(const m of moons){
    assert.ok(search.includes("'"+m.name+"'")&&notes[m.name]);
    assert.ok(m.a*(1-m.e)>worlds[m.parent][0]+m.radius);
    assert.ok(m.period>0&&m.gravity>0);
    assert.ok(distance(m.path[0],m.path.at(-1))<1e-6);
  }
});
test('plotted paths coincide with propagated positions, with physical speeds and light times',()=>{
  for(const m of moons){
    assert.ok(distance(m.at(m.period),m.at(0))<.00001);
    const mu=worlds[m.parent][1]+m.gm;
    for(let k=0;k<=240;k+=10){
      const E=k*Math.PI/120;
      const t=m.period*((E-m.e*Math.sin(E))/(2*Math.PI)-m.anomaly/360);
      const p=m.at(t);
      assert.ok(distance(p,m.path[k])<1e-5,m.name);
      assert.ok(Math.abs(length(p)-p.distance)<1e-6);
      assert.ok(Math.abs(p.speed**2-mu*(2/p.distance-1/m.a))<1e-7);
      assert.ok(Math.abs(p.delay*299792.458-p.distance)<1e-7);
    }
  }
});
test('Triton moves opposite to Proteus, and all viewing rotations preserve distance',()=>{
  for(const m of moons){
    const a=m.at(0),b=m.at(5);
    const retrograde=a.x*b.y-b.x*a.y<0;
    assert.equal(retrograde,m.name==='Triton');
    for(const angle of [0,15,270,360]){
      for(const elevation of [0,32,90]){
        const p=project(a,angle,elevation);
        assert.ok(Math.abs(Math.hypot(p.x,p.y,p.depth)-length(a))<1e-6);
      }
    }
  }
  const lunar=system('Earth')[0];
  assert.ok(lunar.period/day>27&&lunar.period/day<28);
  assert.ok(Math.abs(lunar.gravity-1.62)<.01);
});
test('moon URLs handle invalid parameters and infer the parent from the selected body',()=>{
  const view=selection(new URLSearchParams('moon=Triton&planet=Earth&days=1.5&angle=12&tilt=90&fit=moon&size=true'));
  assert.deepEqual(view,{moon:'Triton',parent:'Neptune',days:1.5,angle:12,tilt:90,physical:true,focus:true});
  const invalid=selection(new URLSearchParams('moon=constructor&planet=Pluto&days=-1&angle=361&tilt=NaN'));
  assert.equal(invalid.moon,'Europa');
  assert.equal(invalid.tilt,32);
  assert.equal(invalid.days,0);
});
