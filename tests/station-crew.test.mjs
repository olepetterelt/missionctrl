import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {people} from '../astronauts/people.js';
import {byName,profiles,comparison,time} from '../astronauts/model.js';
import {stations,assigned,identify,logFor,walks} from '../space-stations/catalog.js';

test('station modules have unique cells and form connected trees',()=>{
  assert.equal(stations.iss.modules.length,14);
  assert.equal(stations.tiangong.modules.length,3);
  for(const {modules,initial} of Object.values(stations)){
    const names=new Map(modules.map(([name,parent])=>[name,parent]));
    assert.equal(names.size,modules.length);
    assert.ok(names.has(initial));
    assert.equal(new Set(modules.map(m=>m.slice(2,4).join(','))).size,modules.length);
    assert.equal(modules.filter(m=>m[1]===null).length,1);
    for(const [start] of modules){
      const visited=new Set();
      for(let name=start;name!==null;name=names.get(name)){
        assert.ok(names.has(name)&&!visited.has(name));visited.add(name);
      }
    }
  }
});
test('mixed or missing crew assignments never default to a station',()=>{
  assert.equal(identify('ISS'),'iss');
  assert.equal(identify('International Space Station'),'iss');
  assert.equal(identify('Tiangong space station'),'tiangong');
  for(const name of [null,'Unassigned','Mission to orbit',undefined])assert.equal(identify(name),undefined);
});
test('only reported ports can place visiting spacecraft on a diagram',()=>{
  const craft=['Harmony zenith','HARMONY forward','Prichal nadir','Tianhe aft','Disharmony','',null].map(port=>({port}));
  const {groups,other}=assigned('iss',craft);
  assert.deepEqual(groups.get('Harmony'),craft.slice(0,2));
  assert.deepEqual(groups.get('Prichal'),[craft[2]]);
  assert.deepEqual(other,craft.slice(3));
  assert.deepEqual(assigned('tiangong',craft).groups.get('Tianhe'),[craft[3]]);
  assert.equal(assigned('iss').other.length,0);
});
test('Expedition 75 archive counts outings once and credits both participants',()=>{
  const all=logFor('');
  assert.equal(all.events.length,9);
  assert.equal(logFor('Sophie Adenot').minutes,19*60+42);
  assert.equal(logFor('Joshua Kutryk').events.length,5);
  assert.equal(logFor('Anil Menon').events.length,8);
  assert.equal(people.reduce((sum,p)=>sum+logFor(p.name).minutes,0),all.minutes*2);
  for(const [date,minutes,a,b] of walks){
    assert.ok(Date.parse(date)&&minutes>0&&a!==b);
    assert.ok(byName(a)&&byName(b));
  }
});
test('directory and site search agree on every crew profile',()=>{
  const entries=JSON.parse(readFileSync(new URL('../labs/profiles.json',import.meta.url)));
  assert.deepEqual(entries.filter(e=>e[0]==='astronauts').map(e=>e[1]),people.map(p=>p.name));
  assert.equal(new Set(people.map(p=>p.name)).size,21);
  for(const p of people){
    for(const f of p.flights){
      assert.ok(f.days&&Number.isFinite(f.year));
      assert.doesNotMatch(f.mission,/current|ongoing/i);
    }
    if(p.assignment)assert.equal(p.craft,'Expedition 75');
  }
});
test('completed flight counts and durations exclude assignments',()=>{
  for(const [name,n,d] of [['Peggy Whitson',5,695],['Michael Fincke',4,549],['Oleg Kononenko',5,1111],['Don Pettit',4,590],['Jessica Watkins',1,170],['Luke Delaney',0,0]]){
    const p=byName(name);
    assert.equal(p.flights.length,n);
    assert.equal(p.totalDays,d);
  }
  assert.equal(time(byName('Yuri Gagarin').totalDays),'108 min');
  assert.equal(byName('Andre Douglas').flights.length,0);
});
test('search supports crew, agency, craft, sorting and safe shared comparisons',()=>{
  assert.equal(profiles('artemis','Integrity').length,4);
  assert.equal(profiles('expedition','').length,6);
  assert.equal(profiles('soviet','Vostok').length,2);
  assert.equal(profiles('nasa','crew 11')[0].name,'Michael Fincke');
  assert.equal(profiles('','', 'time')[0].name,'Oleg Kononenko');
  assert.equal(profiles('','', 'eva')[0].name,'Peggy Whitson');
  assert.equal(comparison(new URLSearchParams('a=none&b=Luke+Delaney')).length,1);
  assert.equal(comparison(new URLSearchParams('a=Don+Pettit&b=Don+Pettit')).length,1);
});
