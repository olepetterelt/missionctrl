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
