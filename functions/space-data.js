const library = 'https://ll.thespacedevs.com/2.3.0/';
const mars = 'https://mars.nasa.gov/rss/api/?feed=weather&category=msl&feedtype=json';
const archive = 'https://exoplanetarchive.ipac.caltech.edu/TAP/sync?format=json&query=';
const hour = 3600;
const day = 24 * hour;

async function read(url, ttl) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
    cf: { cacheEverything: true, cacheTtlByStatus: { '200': ttl, '201-599': -1 } },
  });
  if (!response.ok) {
    const error = new Error('Source unavailable');
    if (response.status === 429) {
      const delay = Number(response.headers.get('Retry-After'));
      error.retryIn = delay > 0 ? Math.min(3600, delay) : 300;
    }
    throw error;
  }
  return response.json();
}

function results(data) {
  if (!Array.isArray(data.results)) throw new Error('Invalid list');
  return data.results;
}

function launches(search = '', period = 'upcoming') {
  return {
    ttl: search || period === 'previous' ? 3 * hour : hour, source: 'Launch Library 2', url: 'https://thespacedevs.com/llapi',
    async load(ttl) {
      const query = library + 'launches/' + period + '/?limit=20&mode=';
      // Artemis needs the detailed video list even before launch.
      const detailed = period === 'previous' || search === 'Artemis';
      const suffix = search ? '&search=' + encodeURIComponent(search) : '';
      let data;
      try {
        data = await read(query + (detailed ? 'detailed' : 'normal') + suffix, ttl);
      } catch (error) {
        if (!detailed || error.retryIn) throw error;
        data = await read(query + 'normal' + suffix, ttl);
      }
      return results(data).filter(row => row.name && Number.isFinite(Date.parse(row.net))).map(row => ({
        id: row.id, name: row.name, net: row.net, net_precision: row.net_precision, status: row.status,
        window_start: row.window_start, window_end: row.window_end, url: row.url,
        launch_service_provider: { name: row.launch_service_provider?.name },
        rocket: { configuration: { name: row.rocket?.configuration?.name, description: row.rocket?.configuration?.description } },
        pad: { location: { name: row.pad?.location?.name } },
        mission: { name: row.mission?.name, description: row.mission?.description },
        vid_urls: row.vid_urls?.slice(0, 4).map(video => ({ url: video.url })) ?? [],
      }));
    },
  };
}

const eclipseHost = 'https://eclipse.gsfc.nasa.gov/';
const eclipseCatalogs = {
  solar: eclipseHost + 'SEcat5/SE2001-2100.html',
  lunar: eclipseHost + 'LEcat5/LE2001-2100.html',
};

async function eclipseRows(kind, ttl) {
  const response = await fetch(eclipseCatalogs[kind], {
    signal: AbortSignal.timeout(8000),
    cf: { cacheEverything: true, cacheTtlByStatus: { '200': ttl, '201-599': -1 } },
  });
  if (!response.ok) throw new Error('Eclipse catalog unavailable');
  const text = await response.text();
  const rows = [];
  for (const line of text.split('\n')) {
    const map = line.match(/href="([^"]+\/2001-2100\/[^"]+\.gif)"[^>]*>\d+<\/a>/i);
    if (!map) continue;
    const columns = line.replace(/<[^>]+>/g, ' ').trim();
    const entry = columns.match(/^\d+\s+(\d{4} [A-Z][a-z]{2} \d{2})\s+(\d{2}:\d{2}:\d{2})\s+([-\d]+)\s+[-\d]+\s+[-\d]+\s+([NPATH])/);
    if (!entry) continue;
    const date = Date.parse(entry[1] + ' UTC');
    if (!Number.isFinite(date)) continue;
    const seconds = entry[2].split(':').reduce((total, part) => total * 60 + Number(part), 0);
    rows.push({ date: new Date(date).toISOString().slice(0,10), peak: date + (seconds - Number(entry[3])) * 1000,
      type: entry[4], kind,
      url: new URL(map[1], eclipseCatalogs[kind]).href });
  }
  if (rows.length < 150) throw new Error('Incomplete eclipse catalog');
  return rows;
}

const feeds = {
  eclipses: {
    ttl: day, source: 'NASA GSFC eclipse catalogs', url: eclipseHost,
    async load(ttl) {
      const entries = await Promise.all([eclipseRows('solar', ttl), eclipseRows('lunar', ttl)]);
      const today = new Date().toISOString().slice(0, 10);
      return entries.flat().filter(row => row.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 10);
    },
  },
  alerts: {
    ttl: 900, source: 'NOAA Space Weather Prediction Center', url: 'https://www.swpc.noaa.gov/products/alerts-watches-and-warnings',
    async load(ttl) {
      const data = await read('https://services.swpc.noaa.gov/products/alerts.json', ttl);
      if (!Array.isArray(data)) throw new Error('Invalid alert list');
      return data.flatMap(row => {
        const issue = Date.parse(row.issue_datetime?.replace(' ', 'T') + 'Z');
        const summary = row.message?.split(/\r?\n/).find(line => /^(ALERT|WATCH|WARNING|EXTENDED WARNING|CANCEL WARNING|SUMMARY):/.test(line));
        return Number.isFinite(issue) && summary ? [{ issue, summary, code: row.product_id }] : [];
      }).sort((a, b) => b.issue - a.issue).slice(0, 8);
    },
  },
  launches: launches(),
  launchHistory: launches('', 'previous'),
  showers: {
    ttl: day, source: 'International Meteor Organization', url: 'https://www.imo.net/',
    async load(ttl) {
      const years = await read('https://raw.githubusercontent.com/olepetterelt/missionctrl/data/meteors/showers.json', ttl);
      if (!Object.values(years).some(rows => Array.isArray(rows) && rows.length)) throw new Error('No meteor data');
      return years;
    },
  },
  meteorCalendar: {
    ttl: day, source: 'International Meteor Organization', url: 'https://www.imo.net/',
    async load() {
      const year = new Date().getUTCFullYear();
      const calendars = [];
      for (const edition of [year, year + 1]) {
        const url = 'https://www.imo.net/files/meteor-shower/cal' + edition + '.pdf';
        const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(6000) });
        if (response.ok && response.headers.get('Content-Type')?.includes('application/pdf')) calendars.push({ edition, url });
      }
      if (!calendars.length) throw new Error('No checked calendar');
      return calendars;
    },
  },
  starship: launches('Starship'),
  artemis: launches('Artemis'),
  crew: {
    ttl: 3 * hour, source: 'Launch Library 2', url: 'https://thespacedevs.com/llapi',
    async load(ttl) {
      const [people, stations] = await Promise.all([
        read(library + 'astronauts/?in_space=true&limit=50', ttl),
        read(library + 'expeditions/?is_active=true&mode=detailed&limit=20', ttl),
      ]);
      if (people.next || stations.next || !results(people).length) throw new Error('Incomplete crew roster');
      const assignments = new Map();
      for (const expedition of results(stations)) {
        if (!Array.isArray(expedition.crew)) throw new Error('Invalid expedition crew');
        for (const member of expedition.crew) {
          assignments.set(member.astronaut?.id, {
            station: expedition.spacestation?.name,
            expedition: expedition.name,
            role: member.role?.role,
          });
        }
      }
      return [...new Map(results(people)
        .filter(person => person.id && person.name && person.in_space === true &&
          person.type?.name && person.type.name !== 'Non-Human' && person.status?.name !== 'Deceased')
        .map(person => [person.id, {
          name: person.name, agency: person.agency?.abbrev, url: person.url,
          ...assignments.get(person.id),
        }])).values()];
    },
  },
  stationStatus: {
    ttl: 3 * hour, source: 'Launch Library 2', url: 'https://thespacedevs.com/llapi',
    async load(ttl) {
      const records = [];
      for (const id of [4, 18]) {
        const station = await read(library + 'space_stations/' + id + '/?mode=detailed', ttl);
        if (station.id !== id || !station.name || !Number.isInteger(station.docked_vehicles)) {
          throw new Error('Incomplete station record');
        }
        records.push({ id, name: station.name, docked: station.docked_vehicles, url: station.url,
          expeditions: station.active_expeditions?.map(expedition => expedition.name).filter(Boolean) ?? [] });
      }
      try {
        const dockings = results(await read(library + 'docking_events/?docked=true&limit=20&mode=normal', ttl));
        for (const station of records) {
          station.vehicles = dockings.filter(row => (row.space_station_target?.id ?? row.docking_location?.spacestation?.id) === station.id &&
            !row.departure && row.flight_vehicle_chaser?.spacecraft?.name).map(row => ({
              name: row.flight_vehicle_chaser.spacecraft.name,
              mission: row.flight_vehicle_chaser.launch?.name,
              port: row.docking_location?.name, url: row.url,
            }));
        }
      } catch {}
      return records;
    },
  },
  events: {
    ttl: 3 * hour, source: 'Launch Library 2', url: 'https://thespacedevs.com/llapi',
    async load(ttl) {
      return results(await read(library + 'events/upcoming/?limit=30&mode=detailed', ttl))
        .filter(event => event.name && Number.isFinite(Date.parse(event.date)))
        .map(event => ({
          name: event.name, type: event.type?.name, date: event.date, end: event.date_end,
          precision: event.date_precision?.name, description: event.description,
          stations: event.spacestations?.map(station => station.name) ?? [],
          programs: event.program?.map(program => program.name) ?? [],
          url: event.info_urls?.[0]?.url || event.url, webcast: event.vid_urls?.[0]?.url,
        }));
    },
  },
  weather: {
    ttl: 6 * hour, source: 'NASA Curiosity REMS', url: 'https://mars.nasa.gov/msl/weather/',
    async load(ttl) {
      const data = await read(mars, ttl);
      if (!Array.isArray(data.soles)) throw new Error('Invalid REMS list');
      const observed = value => /^-?\d+(?:\.\d+)?$/.test(value ?? '') ? Number(value) : null;
      const observations = data.soles.flatMap(row => {
        const sol = observed(row.sol);
        if (sol === null || !/^\d{4}-\d{2}-\d{2}$/.test(row.terrestrial_date ?? '')) return [];
        return [{
          date: row.terrestrial_date, sol, minimum: observed(row.min_temp), maximum: observed(row.max_temp),
          pressure: observed(row.pressure), wind: observed(row.wind_speed), direction: observed(row.wind_direction),
        }];
      }).filter(row => [row.minimum, row.maximum, row.pressure, row.wind].some(value => value !== null));
      if (!observations.length) throw new Error('No observations');
      return observations.sort((a, b) => b.sol - a.sol).slice(0, 7);
    },
  },
  exoplanets: {
    ttl: day, source: 'NASA Exoplanet Archive', url: 'https://exoplanetarchive.ipac.caltech.edu/',
    async load(ttl) {
      const count = await read(archive + encodeURIComponent('select count(*) from pscomppars'), ttl);
      const recent = await read(archive + encodeURIComponent('select pl_name,hostname,disc_year from pscomppars where disc_year >= ' +
        (new Date().getUTCFullYear() - 1)), ttl);
      const total = count?.[0]?.['count(*)'];
      if (!Number.isInteger(total) || total <= 0 || !Array.isArray(recent)) throw new Error('Invalid planet table');
      return { total, discoveries: recent.filter(row => row.pl_name && row.disc_year)
        .sort((a, b) => b.disc_year - a.disc_year || a.pl_name.localeCompare(b.pl_name))
        .slice(0, 12).map(row => ({ name: row.pl_name, star: row.hostname, year: row.disc_year })) };
    },
  },
  stations: {
    ttl: 3 * hour, source: 'CelesTrak', url: 'https://celestrak.org/NORAD/elements/',
    async load(ttl) {
      const [stationData, visualData] = await Promise.all([
        read('https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=json', ttl),
        read('https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=json', ttl).catch(() => []),
      ]);
      if (!Array.isArray(stationData) || !stationData.length) throw new Error('Invalid element list');
      const selected = new Set([20580, 27386, 25994, 27424, 25338, 28654, 33591]);
      const data = [...stationData, ...(Array.isArray(visualData) ? visualData.filter(row => selected.has(row.NORAD_CAT_ID)) : [])];
      return data.filter(row => row.OBJECT_NAME && row.NORAD_CAT_ID && row.MEAN_MOTION > 0 &&
        Number.isFinite(Date.parse(row.EPOCH + 'Z'))).map(row => ({
          name: row.OBJECT_NAME, id: row.NORAD_CAT_ID, epoch: row.EPOCH + 'Z',
          period: 1440 / row.MEAN_MOTION, inclination: row.INCLINATION, elements: row,
        }));
    },
  },
  reentry: {
    ttl: 3 * hour, source: 'Launch Library 2', url: 'https://thespacedevs.com/llapi',
    async load(ttl) {
      const data = await read(library + 'events/upcoming/?search=reentry&limit=15&mode=detailed', ttl);
      return results(data).filter(event => event.name && Number.isFinite(Date.parse(event.date)))
        .map(event => ({ name: event.name, date: event.date, precision: event.date_precision?.name,
          url: event.info_urls?.[0]?.url || event.url, type: event.type?.name }));
    },
  },
  images: {
    ttl: day, source: 'NASA Image and Video Library', url: 'https://images.nasa.gov/',
    async load(ttl) {
      const query = 'https://images-api.nasa.gov/search?q=international%20space%20station&media_type=image&page_size=30&year_start=';
      const data = await read(query + (new Date().getUTCFullYear() - 1), ttl);
      if (!Array.isArray(data.collection?.items)) throw new Error('Invalid image catalog');
      return data.collection.items.flatMap(item => {
        const row = item.data?.[0];
        return row?.nasa_id && row.title && Number.isFinite(Date.parse(row.date_created))
          ? [{ name: row.title, date: row.date_created, credit: row.photographer || row.center,
            url: 'https://images.nasa.gov/details/' + encodeURIComponent(row.nasa_id) }] : [];
      }).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 8);
    },
  },

};

export const launchLibraryFeeds = ['crew', 'events', 'launches', 'launchHistory', 'starship', 'artemis', 'reentry', 'stationStatus'];
export async function collectLaunchLibraryFeed(name) {
  if (!launchLibraryFeeds.includes(name)) throw new Error('Unknown Launch Library feed');
  const feed = feeds[name];
  const data = await feed.load(feed.ttl);
  return { data, source: feed.source, url: feed.url, updatedAt: Date.now() };
}

const launchSnapshotUrl = 'https://raw.githubusercontent.com/olepetterelt/missionctrl/data/launch-library/launch-library.json';
function listing(snapshots,name,now){
  const payload=snapshots?.[name];
  const age=now-payload?.updatedAt;
  if(!Array.isArray(payload?.data)||!Number.isFinite(age)||age<0||age>7*day*1000)return null;
  const result={...payload,stale:age>2*hour*1000};
  // Keep the webcast after launch. History carries its own freshness clock.
  if(name==='launches'&&Array.isArray(snapshots.launchHistory?.data)){
    const {data,updatedAt}=snapshots.launchHistory;
    const recent=data.filter(row=>/\bArtemis\s+(III|3)\b/i.test(row?.name)
      &&Date.parse(row.net)<=now&&now-Date.parse(row.net)<day*1000);
    if(recent.length)result.recent={updatedAt,data:recent};
  }
  return result;
}

async function launchSnapshot(name) {
  try {
    const snapshots=await read(launchSnapshotUrl,300);
    const now=Date.now();
    const names=name==='flightDesk'?['launches','events','artemis','launchHistory','crew']:[name];
    const records=Object.fromEntries(names.map(id=>[id,listing(snapshots,id,now)]));
    const values=Object.values(records);
    if(!values.some(Boolean))return null;
    const ttl=values.some(v=>!v||v.stale)?60:300;
    return Response.json(names.length===1?records[name]:records,{
      headers:{'Cache-Control':'public, max-age='+ttl}
    });
  } catch {return null;}
}

const smallBodyNames = new Set(['approaches', 'comets', 'fireballs']);
const snapshotUrl = 'https://raw.githubusercontent.com/olepetterelt/missionctrl/data/small-bodies/small-bodies.json';

async function smallBodySnapshot(name, request, env) {
  let candidate;
  try {
    const response = await env?.ASSETS?.fetch(new URL('/data/small-bodies.json', request.url));
    if (response?.ok) candidate = (await response.json())?.[name];
  } catch {}
  try {
    const published = (await read(snapshotUrl, hour))?.[name];
    if (Array.isArray(published?.data) && published.updatedAt > (candidate?.updatedAt ?? 0)) candidate = published;
  } catch {}
  const age = Date.now() - candidate?.updatedAt;
  if (age >= 0 && age <= 7 * day * 1000) {
    return Response.json({ ...candidate, stale: age > 12 * hour * 1000 }, {
      headers: { 'Cache-Control': 'public, max-age=600' },
    });
  }
  return Response.json({ error: 'Snapshot unavailable' }, {
    status: 502, headers: { 'Cache-Control': 'public, max-age=300' },
  });
}

function currentResponse(name,payload,now){
  // Many pages reuse the same station elements. Never cache beyond their
  // remaining upstream lifetime, or extend the stale fallback's lifetime.
  const remaining=Math.floor(feeds[name].ttl-(now-payload.updatedAt)/1000);
  const ttl=name==='stations'?Math.min(900,remaining):0;
  return Response.json(payload,{headers:{'Cache-Control':ttl>0?'public, max-age='+ttl:'no-store'}});
}

export async function onRequestGet({ request, waitUntil, env }) {
  const name = new URL(request.url).searchParams.get('feed');
  if (smallBodyNames.has(name)) return smallBodySnapshot(name, request, env);
  if(name==='flightDesk'){
    return await launchSnapshot(name) || new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});
  }
  if(name==='almanac'){
    // Fixed sources only. Reuse the individual caches, cooldowns and stale flags.
    const entries=await Promise.all(['eclipses','exoplanets','showers'].map(async id=>{
      try{
        const url=new URL('/space-data?feed='+id,request.url);
        const result=await onRequestGet({request:new Request(url),waitUntil,env});
        if(result.ok)return [id,await result.json()];
      }catch{}
      return [id,null];
    }));
    const complete=entries.every(([,item])=>item&&!item.stale);
    return Response.json(Object.fromEntries(entries),{
      headers:{'Cache-Control':complete?'public, max-age=3600':'no-store'}
    });
  }
  if (launchLibraryFeeds.includes(name)) {
    const response = await launchSnapshot(name);
    if (response) return response;
  }
  if (!Object.hasOwn(feeds, name)) return new Response('Unknown data feed', { status: 404 });
  const feed = feeds[name];
  const cache = globalThis.caches?.default;
  const key = new Request(new URL('/space-data?feed=' + name, request.url), { method: 'GET' });
  const cooldownKey = new Request(new URL('/space-data?cooldown=' + name, request.url), { method: 'GET' });
  let previous;
  let cooldown;
  try {
    [previous, cooldown] = await Promise.all([
      cache?.match(key).then(response => response?.json()),
      cache?.match(cooldownKey),
    ]);
  } catch {}
  const now = Date.now();
  if (previous && now - previous.updatedAt < feed.ttl * 1000) {
    return currentResponse(name,previous,now);
  }
  try {
    if (cooldown) throw new Error('Source retry deferred');
    const data = await feed.load(feed.ttl);
    const payload = { data, source: feed.source, url: feed.url, updatedAt: now, stale: false };
    if (cache) {
      waitUntil(cache.put(key, Response.json(payload, {
        headers: { 'Cache-Control': 'public, max-age=604800' },
      })).catch(() => {}));
    }
    return currentResponse(name,payload,Date.now());
  } catch (error) {
    if (cache && error.retryIn) {
      waitUntil(cache.put(cooldownKey, new Response('', {
        headers: { 'Cache-Control': 'public, max-age=' + error.retryIn },
      })).catch(() => {}));
    }
    if (previous) {
      return Response.json({ ...previous, stale: true }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return Response.json({ error: 'Source unavailable', source: feed.source, url: feed.url }, {
      status: 502, headers: { 'Cache-Control': 'no-store' },
    });
  }
}
