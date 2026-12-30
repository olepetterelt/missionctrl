import { readFileSync, existsSync, readdirSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { climate, pictures, planets, onRequestGet } from '../functions/science.js';
import { occultation } from '../labs/geometry.js';

const request = query => onRequestGet({request:new Request('https://missionctrl.test/science?'+query)});

test('sitemap includes all local pages and each page resolves',()=>{
  const expected = ['/',...readdirSync('.').filter(dir=>existsSync(dir+'/index.html')).map(dir=>'/'+dir+'/')];
  const links=[...readFileSync('sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
  assert.deepEqual(links.sort(),expected.sort());
});
test('archive snapshot has unique names, chronological sols and intact columns',()=>{
  for(const [name,len] of [['planets',13],['climate',8]]) {
    const {rows,updated}=JSON.parse(readFileSync('labs/'+name+'.json'));
    assert.ok(updated>0&&rows.length>4000);
    assert.ok(rows.every(row=>row.length===len));
    assert.equal(rows.length,new Set(rows.map(row=>row[0])).size);
    if(name==='climate')assert.ok(rows.slice(1).every((r,i)=>r[0]>rows[i][0]));
  }
});
test('preserves zeros and gaps, drops invalid weather reports',()=>{
  assert.deepEqual(climate({soles:[
    {sol:'5',terrestrial_date:'2026-01-01',ls:'0',min_temp:'-15',max_temp:'0',pressure:'--'},
    {sol:'6',terrestrial_date:'2026-01-02',pressure:'--'},
  ]}),[[5,'2026-01-01',-15,0,null,null,null,0]]);
});
test('catalog omits mass and radius limits and keeps provenance',()=>{
  const p={pl_name:'Example b',hostname:'Example',pl_rade:1,pl_radelim:1,pl_bmasse:2,pl_bmasselim:-1,pl_bmassprov:'Msini'};
  const rows=planets([p,p]);
  assert.equal(rows.length,1);
  assert.deepEqual(rows[0].slice(2,5),[null,null,'Msini']);
});
test('photos are scoped to the requested rover day and trusted NASA URLs',()=>{
  const good={url:'https://mars.nasa.gov/test.jpg',sol:0,date_taken:'2025-01-01T11:15:01'};
  const rows=pictures({images:[good,good,{...good,sol:1,url:'https://mars.nasa.gov/other.jpg'},{...good,url:'https://mars.nasa.gov.example.org/bad'}]},0);
  assert.equal(rows.length,1);
  assert.equal(rows[0].time,Date.UTC(2025,0,1,11,15,1));
});
test('only recognized feeds and integer pages and sols reach NASA',async()=>{
  for(const q of ['constructor','https://example.org']) assert.equal((await request('feed='+q)).status,404);
  for(const q of ['sol=-1','sol=','sol=1e3','page=100','page=0.5'])assert.equal((await request('feed=curiosity&'+q)).status,400);
});
test('Perseverance sol endpoint returns one complete list, paginated locally',async({mock})=>{
  mock.method(globalThis,'fetch',async url=>{
    assert.match(url,/&sol=18$/);
    return Response.json({images:Array.from({length:62},(_,i)=>({sol:18,url:'https://mars.nasa.gov/'+i+'.jpg'}))});
  });
  const {rows,more}=await (await request('feed=perseverance&sol=18&page=1')).json();
  assert.equal(rows.length,2);assert.equal(more,false);
});
test('invalid upstream payloads do not become successful empty catalogs',async({mock})=>{
  mock.method(globalThis,'fetch',async()=>Response.json([]));
  assert.equal((await request('feed=planets')).status,502);
});
test('transit model is symmetric, continuous through ingress and respects disk areas',()=>{
  assert.equal(occultation(1.1,.1),0);
  assert.equal(occultation(0,.5),.25);
  assert.equal(occultation(0,2),1);
  for(const r of [.01,.1,.5,.99]){
    let prev=r*r;
    for(let i=0;i<=200;i++){
      const d=i/100, v=occultation(d,r);
      assert.equal(v,occultation(-d,r));
      assert.ok(v>=-1e-8&&v<=prev+1e-8);prev=v;
    }
  }
});
