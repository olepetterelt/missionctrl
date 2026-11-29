import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { onRequestGet } from '../functions/space-data.js';

const request = feed => new Request('https://missionctrl.test/space-data?feed=' + feed);

test('rejects names outside the feed allowlist', async () => {
  const response = await onRequestGet({ request: request('constructor') });
  assert.equal(response.status, 404);
});

test('crew removes non-humans, deduplicates by ID and uses expedition assignments', async ({ mock }) => {
  mock.method(globalThis, 'fetch', async url => Response.json(String(url).includes('expeditions') ?
    { results: [{ name: 'Expedition', spacestation: { name: 'ISS' }, crew: [
      { astronaut: { id: 42 }, role: { role: 'Commander' } },
    ] }] } :
    { results: [
      { id: 42, name: 'Example Crew', in_space: true, type: { name: 'Government' } },
      { id: 42, name: 'Example Crew', in_space: true, type: { name: 'Government' } },
      { id: 43, name: 'Another Crew', in_space: true, type: { name: 'Private' } },
      { id: 44, name: 'Starman', in_space: true, type: { name: 'Non-Human' } },
      { id: 45, name: 'Landed Crew', in_space: false, type: { name: 'Government' } },
    ] }));
  const payload = await (await onRequestGet({ request: request('crew') })).json();
  assert.deepEqual(payload.data.map(row => [row.name, row.station ?? null, row.role ?? null]), [
    ['Example Crew', 'ISS', 'Commander'], ['Another Crew', null, null],
  ]);
});

test('Mars observations retain missing values and dates', async ({ mock }) => {
  mock.method(globalThis, 'fetch', async () => Response.json({ soles: [
    { sol: '20', terrestrial_date: '2026-08-25', min_temp: '-71', max_temp: '-5', pressure: '777', wind_speed: '--' },
    { sol: '19', terrestrial_date: '2026-08-24', min_temp: '--', max_temp: '--', pressure: '--' },
    { sol: '21', terrestrial_date: '2026-08-26', min_temp: '--', max_temp: '-4', pressure: '770' },
  ] }));
  const payload = await (await onRequestGet({ request: request('weather') })).json();
  assert.deepEqual(payload.data.map(({ sol, date, minimum, maximum, wind }) => [sol, date, minimum, maximum, wind]), [
    [21, '2026-08-26', null, -4, null], [20, '2026-08-25', -71, -5, null],
  ]);
});

test('last successful snapshot survives upstream 429 and throttles retries', async ({ mock }) => {
  const bag = new Map();
  let failed = false;
  let requests = 0;
  const storage = {
    match: async key => bag.get(key.url)?.clone(),
    put: async (key, value) => { bag.set(key.url, value.clone()); },
  };
  Object.defineProperty(globalThis, 'caches', { configurable: true, value: { default: storage } });
  try {
    mock.method(globalThis, 'fetch', async () => {
      requests++;
      return failed ? new Response('', { status: 429, headers: { 'Retry-After': '420' } })
        : Response.json([{ issue_datetime: '2026-11-22 00:00:00', message: 'WATCH: Example', product_id: 'TEST' }]);
    });
    const context = { request: request('alerts'), waitUntil: task => task };
    const latest = await (await onRequestGet(context)).json();
    assert.equal(latest.stale, false);
    assert.equal(latest.data.length, 1);
    await onRequestGet(context);
    assert.equal(requests, 1);
    const key = request('alerts').url;
    bag.set(key, Response.json({ ...latest, updatedAt: Date.now() - 86400000 }));
    failed = true;
    const stale = await (await onRequestGet(context)).json();
    assert.equal(stale.stale, true);
    assert.deepEqual(stale.data, latest.data);
    await onRequestGet(context);
    assert.equal(requests, 2);
  } finally {
    delete globalThis.caches;
  }
});

test('malformed upstream data fails without publishing a snapshot', async ({ mock }) => {
  mock.method(globalThis, 'fetch', async () => Response.json({ count: 5, data: 'wrong' }));
  const response = await onRequestGet({ request: request('weather') });
  assert.equal(response.status, 502);
});

test('small-body page requests use published snapshots without calling the JPL API', async ({ mock }) => {
  const now = Date.now();
  const data = { comets: { updatedAt: now, data: [], source: 'NASA/JPL', url: 'https://ssd.jpl.nasa.gov/' } };
  mock.method(globalThis, 'fetch', async url => {
    assert.equal(new URL(url).hostname, 'raw.githubusercontent.com');
    return Response.json(data);
  });
  const response = await onRequestGet({ request: request('comets') });
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).data, []);
});

test('approximate comet position agrees with a Horizons reference sample', () => {
  const context = { window: {} };
  vm.runInNewContext(readFileSync(new URL('../sky-math.js', import.meta.url), 'utf8'), context);
  const { cometRaDec, crossings, moonPos } = context.window.skyMath;
  const degrees = 180 / Math.PI;
  // C/2026 V2, 2026-11-29 20:00 UTC. Horizons ICRF observer output: 57.80937°, −31.16992°.
  const sample = cometRaDec(2461374.333333333, [0.9873, 2.265, 123.49, 32.48, 311.80, 2461350.19]);
  assert.ok(Math.abs(sample.ra * degrees - 57.80937) < 0.1);
  assert.ok(Math.abs(sample.dec * degrees + 31.16992) < 0.1);
  const start = Date.parse('2026-11-29T19:40:00Z');
  const { rise } = crossings(moonPos, start, 58.97, 5.73);
  assert.ok(rise.timestamp > start);
  assert.ok(rise.azimuth > 22.5 && rise.azimuth < 67.5);
});
