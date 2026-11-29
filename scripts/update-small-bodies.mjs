import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';

const base = 'https://ssd-api.jpl.nasa.gov/';
const destination = path.resolve(process.argv[2] ?? 'data/small-bodies.json');
const feeds = {
  approaches: [
    'cad.api?dist-max=0.05&date-max=%2B7&sort=dist&limit=30',
    'NASA/JPL CNEOS', 'https://cneos.jpl.nasa.gov/ca/',
    rows => rows.filter(row => row.des && row.jd && row.dist).map(row => ({
      name: row.des, julianDate: Number(row.jd), distance: Number(row.dist),
      minimumDistance: Number(row.dist_min), maximumDistance: Number(row.dist_max),
      velocity: Number(row.v_rel), uncertainty: row.t_sigma_f,
    })),
  ],
  comets: [
    'sbdb_query.api?sb-kind=c&fields=full_name,epoch,e,q,i,om,w,tp,tp_cal&sort=-epoch&limit=40',
    'NASA/JPL Small-Body Database', 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html',
    rows => rows.filter(row => row.full_name && row.q && row.tp_cal).map(row => ({
      name: row.full_name.trim(), distance: Number(row.q), perihelion: row.tp_cal, epoch: Number(row.epoch),
      orbit: [row.e, row.q, row.i, row.om, row.w, row.tp].map(value => value == null ? null : Number(value)),
    })),
  ],
  fireballs: [
    'fireball.api?limit=10', 'NASA/JPL CNEOS', 'https://cneos.jpl.nasa.gov/fireballs/',
    rows => rows.filter(row => row.date).map(row => ({
      date: row.date, latitude: row.lat ? row.lat + '° ' + row['lat-dir'] : null,
      longitude: row.lon ? row.lon + '° ' + row['lon-dir'] : null, energy: row['impact-e'],
    })),
  ],
};

let previous = {};
try {
  previous = JSON.parse(await readFile(destination, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const snapshots = { ...previous };
let updated = 0;
for (const [name, [query, source, url, normalize]] of Object.entries(feeds)) {
  try {
    const response = await fetch(base + query, { signal: AbortSignal.timeout(15000) });
    if (response.status === 429) {
      console.error('JPL requested a retry delay; retaining remaining snapshots.');
      break;
    }
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    const values = data.data ?? (Number(data.count) === 0 ? [] : null);
    if (!Array.isArray(data.fields) || !Array.isArray(values) || !data.signature?.source?.includes('NASA/JPL')) {
      throw new Error('Unexpected JPL payload');
    }
    const rows = values.map(row => Object.fromEntries(data.fields.map((field, index) => [field, row[index]])));
    const entries = normalize(rows);
    if (rows.length && !entries.length) throw new Error('No valid rows in a nonempty payload');
    snapshots[name] = { data: entries, source, url, updatedAt: Date.now() };
    updated++;
    console.log(name, entries.length, 'records');
  } catch (error) {
    console.error(name, error.message, '· previous snapshot retained');
  }
}
if (!updated) {
  console.error('No new snapshots could be generated.');
  process.exitCode = 1;
} else {
  await mkdir(path.dirname(destination), { recursive: true });
  const temporary = destination + '.' + process.pid + '.tmp';
  await writeFile(temporary, JSON.stringify(snapshots, null, 2) + '\n');
  await rename(temporary, destination);
}
