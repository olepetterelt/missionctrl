import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import satellite from '../vendor/satellite-6.0.1.min.js';
import {report,isCurrent,forecast,segments,nightBoundary} from '../iss-orbit.js';
import {viewingWindow} from '../meteor-window.js';
import {onRequest} from '../functions/n2yo.js';
import {parseCalendar} from '../scripts/update-showers.mjs';

const context = {window:{}};
vm.runInNewContext(readFileSync(new URL('../sky-math.js',import.meta.url),'utf8'),context);
const sky = context.window.skyMath;
const showers = JSON.parse(readFileSync(new URL('../data/showers.json',import.meta.url)));
const station = {
  "name": "ISS (ZARYA)",
  "id": 25544,
  "epoch": "2026-12-30T05:10:32.122848Z",
  "period": 92.8996078761743,
  "inclination": 51.6326,
  "elements": {
    "OBJECT_NAME": "ISS (ZARYA)",
    "OBJECT_ID": "1998-067A",
    "EPOCH": "2026-12-30T05:10:32.122848",
    "MEAN_MOTION": 15.50060364,
    "ECCENTRICITY": 0.00064275,
    "INCLINATION": 51.6326,
    "RA_OF_ASC_NODE": 49.8177,
    "ARG_OF_PERICENTER": 183.1613,
    "MEAN_ANOMALY": 176.9336,
    "EPHEMERIS_TYPE": 0,
    "CLASSIFICATION_TYPE": "U",
    "NORAD_CAT_ID": 25544,
    "ELEMENT_SET_NO": 999,
    "REV_AT_EPOCH": 60214,
    "BSTAR": 0.00017179874,
    "MEAN_MOTION_DOT": 0.00009385,
    "MEAN_MOTION_DDOT": 0
  }
};
const reference = 1798657143000;

test('SGP4 agrees with Where the ISS at? on 30 December 2026 at 18:59:03 UTC',()=>{
  const points=forecast(station,reference,satellite,reference);
  assert.equal(points.length,91);
  assert.equal(points.at(-1).time,reference+5400000);
  assert.ok(Math.abs(points[0].lat+21.13158)<.02);
  assert.ok(Math.abs(points[0].lon-5.25651)<.02);
  assert.ok(Math.abs(points[0].altitude-426.016)<.1);
});

test('the past trail preserves the 90-minute prediction and its date-line crossing',()=>{
  const now=Date.parse('2026-12-30T19:17:02Z');
  const samples=forecast(station,now,satellite,now,15);
  assert.equal(samples.length,106);
  assert.equal(samples[0].time,now-15*60000);
  const future=samples.slice(15);
  assert.deepEqual(future,forecast(station,now,satellite,now));
  const [east,west]=segments(future);
  assert.equal(east.at(-1).lon,180);
  assert.equal(west[0].lon,-180);
  assert.equal(east.at(-1).lat,west[0].lat);
  assert.ok(Math.abs(future.at(-1).lon-future[0].lon)>30);
});

test('no forecast for missing, malformed, future or expired orbital data',()=>{
  for (const row of [null,{}, {...station,epoch:'bad'}, {...station,elements:{NORAD_CAT_ID:25544}},
    {...station,epoch:'2027-01-01T00:00Z'}, {...station,epoch:'2026-12-20T00:00Z'}]) {
    assert.equal(forecast(row,reference,satellite,reference),null);
  }
});

test('position reports must carry a real timestamp and valid coordinates',()=>{
  const row={latitude:0,longitude:-180,timestamp:reference/1000};
  assert.ok(isCurrent(report(row,reference),reference));
  assert.equal(isCurrent(report(row,reference),reference+91000),false);
  for (const patch of [{latitude:' '},{latitude:null},{longitude:181},{timestamp:null},{timestamp:reference}]) {
    assert.equal(report({...row,...patch},reference),null);
  }
  const n2yo=report({positions:[{satlatitude:20,satlongitude:15,timestamp:row.timestamp}]},reference);
  assert.equal(n2yo.source,'N2YO');
  assert.ok(Number.isNaN(n2yo.speed));
});

test('both directions of date-line crossings split cleanly',()=>{
  for(const sign of [-1,1]){
    const [a,b]=segments([{lat:14,lon:179*sign},{lat:18,lon:-179*sign}]);
    assert.deepEqual(a.at(-1),{lat:16,lon:180*sign});
    assert.deepEqual(b[0],{lat:16,lon:-180*sign});
  }
});

test('terminator agrees with the solar horizon in each hemisphere',()=>{
  for (const month of [2,5,8,11]) {
    const time=Date.UTC(2026,month,21,12);
    const jd=sky.jde(new Date(time)),sun=sky.sunPos(jd);
    const boundary=nightBoundary(time,sky);
    assert.equal(boundary[0].lat,sun.dec>0?-90:90);
    for(const p of boundary.slice(1,-1)){
      const alt=sky.altAz(sun.ra,sun.dec,sky.siderealTime(jd,p.lon),p.lat*Math.PI/180).alt;
      assert.ok(Math.abs(alt)<1e-8);
    }
  }
});

test('IMO table ingestion accepts variable spacing and signs and rejects partial editions',()=>{
  const lines=['QUA','LYR','ETA','PER','DRA','ORI','LEO','GEM','URS'].map(code=>
    'Test (010 '+code+')      Dec 28–Jan 12   Jan 04     283 ◦. 15   230◦   −49◦   41     2.1    80+');
  const text='2027 Meteor Shower Calendar\n'+lines.join('\n');
  const first=parseCalendar(text,2027)[0];
  assert.deepEqual(first,{name:'Quadrantids',date:'2027-01-04',ra:230,dec:-49,zhr:'80+'});
  assert.throws(()=>parseCalendar(text,2028));
  assert.throws(()=>parseCalendar(text.replace('QUA','ZZZ'),2027));
});

test('local meteor windows respect polar darkness, radiant altitude and elapsed dates',()=>{
  const shower=showers['2027'][0];
  const north={lat:58.97,lon:5.73};
  const window=viewingWindow(shower,north,reference,sky);
  assert.ok(window.end>window.start);
  assert.equal(viewingWindow(shower,{lat:-70,lon:5.73},reference,sky),undefined);
  assert.equal(viewingWindow(shower,north,Date.parse('2027-01-09'),sky),undefined);
  for(let t=window.start;t<=window.end;t+=600000){
    const jd=sky.jde(new Date(t)),lst=sky.siderealTime(jd,north.lon),deg=Math.PI/180;
    const sun=sky.sunPos(jd);
    assert.ok(sky.altAz(sun.ra,sun.dec,lst,north.lat*deg).alt<=-12*deg);
    assert.ok(sky.altAz(shower.ra*deg,shower.dec*deg,lst,north.lat*deg).alt>=20*deg);
  }
});

test('N2YO only treats an explicitly empty prediction as zero visible passes',async ({mock})=>{
  const context={request:new Request('https://missionctrl.test/n2yo?type=passes'),env:{N2YO_API_KEY:'fixture'}};
  let response;
  mock.method(globalThis,'fetch',async()=>Response.json(response));
  for (const payload of [{info:{passescount:0}}, {info:{}}, {error:'Unavailable'}, {info:{passescount:1},passes:[{startUTC:42}]}]) {
    response=payload;
    const data=await (await onRequest(context)).json();
    assert.deepEqual(data.passes,payload.info?.passescount===0?[]:payload.passes);
  }
});

import {sunlit,sampleOrbit,passes,freshOrbit,included,bearing} from '../satellites/prediction.js';
import {calendar as passCalendar,passEvent} from '../satellites/events.js';
import {visualPasses} from '../satellites/visible.js';
import {craft} from '../satellites/craft.js';

test('cylindrical shadow distinguishes the night side from high limb and sunward positions',()=>{
  const sun={ra:0,dec:0};
  assert.equal(sunlit({x:6800,y:0,z:0},sun),true);
  assert.equal(sunlit({x:-6800,y:0,z:0},sun),false);
  assert.equal(sunlit({x:-1200,y:6600,z:0},sun),true);
  assert.equal(sunlit({x:0,y:0,z:-6800},{ra:1,dec:Math.PI/2}),false);
  assert.deepEqual([0,90,180,270,359].map(bearing),['N','E','S','W','N']);
});
test('SGP4 pass boundaries, true peaks and light windows agree with one-second samples',()=>{
  const sample=sampleOrbit(station.elements,{lat:40.71,lon:-74.01},satellite,sky);
  const now=Date.UTC(2026,11,31,1);
  const rows=passes(sample,now,48);
  assert.equal(rows.length,12);
  assert.equal(included(rows,now,10,true).length,3);
  for(const p of rows){
    assert.ok(p.start>=now&&p.end>p.start&&p.peak.km>300);
    assert.ok(sample(p.start-1000).el<10&&sample(p.end+1000).el<10);
    assert.ok(p.points.every(point=>point.el>=10&&point.el<=p.peak.el));
    for(const w of p.windows){
      assert.ok(w.end-w.start>=10000);
      for(let t=w.start;t<=w.end;t+=1000){
        const point=sample(t,true);
        assert.ok(point.light&&point.altitude<=-6);
      }
    }
  }
  assert.equal(passes(sample,rows[0].peak.time,1)[0].start,rows[0].start);
  assert.equal(passes(sample,rows[0].start-60000,1)[0].end,rows[0].end);
  assert.ok(included(rows,now,60,false).every(p=>p.peak.el>=60));
  assert.equal(included(rows,rows.at(-1).end,10,false).length,0);
});
test('no false passes for low inclination or expired elements',()=>{
  const sample=sampleOrbit(station.elements,{lat:85,lon:0},satellite,sky);
  assert.deepEqual(passes(sample,reference,24),[]);
  assert.ok(freshOrbit(station.epoch,reference));
  assert.ok(!freshOrbit(station.epoch,reference+72*3600000));
  assert.ok(!freshOrbit(station.epoch,reference-86400000));
  assert.ok(!freshOrbit('invalid',reference));
});
test('pass calendar escapes text, folds UTF-8 and identifies a tentative UTC event',()=>{
  const sample=sampleOrbit(station.elements,{lat:40.71,lon:-74.01},satellite,sky);
  const pass=passes(sample,reference,24)[0];
  const event=passEvent(station,pass,'Tromsø, Norway;\nOther');
  const text=passCalendar(event,25544,reference);
  assert.ok(text.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
  assert.ok(text.includes('Tromsø\\, Norway\\;\\nOther'));
  assert.match(text,/DTSTART:\d{8}T\d{6}Z\r\nDTEND:\d{8}T\d{6}Z/);
  assert.match(text,/STATUS:TENTATIVE/);
  assert.equal(passCalendar(event,25544,pass.end),null);
  assert.equal(passCalendar(event,'invalid',reference),null);
});
test('visible pass reports retain ongoing sightings and reject malformed and expired predictions',()=>{
  const list=[{startUTC:180,endUTC:260,maxEl:30,startVisibility:190},{startUTC:90,endUTC:120,maxEl:12,startVisibility:1},
    {startUTC:50,endUTC:95,maxEl:40},null,{startUTC:220,endUTC:110,maxEl:100}];
  assert.deepEqual(visualPasses(list,100000).map(r=>[r.startUTC,r.ongoing,r.length]),[[90,true,'30 s'],[190,false,'1 min']]);
  assert.throws(()=>visualPasses([{}]));
  assert.throws(()=>visualPasses(null));
  assert.deepEqual(visualPasses([]),[]);
});
test('spacecraft profiles have sources and valid internal links and signal destinations',()=>{
  assert.equal(craft.length,new Set(craft.map(r=>r.name)).size);
  const menu=readFileSync(new URL('../deep-space/index.html',import.meta.url),'utf8');
  for(const c of craft){
    assert.equal(new URL(c.source).protocol,'https:');
    if(c.route)assert.ok(readFileSync(new URL('..'+c.route+'index.html',import.meta.url)).length);
    if(c.signal)assert.ok(menu.includes('value="'+c.signal+'"'));
  }
});
