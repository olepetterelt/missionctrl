// Times are UTC milliseconds. Keep published telemetry separate from SGP4 estimates.
const degrees = 180 / Math.PI;
const minute = 60000;

function number(value) {
  if (typeof value === 'string' && value.trim()) return Number(value);
  return typeof value === 'number' ? value : NaN;
}

export function report(data, now) {
  const row = data?.positions?.[0];
  const lat = number(row ? row.satlatitude : data?.latitude);
  const lon = number(row ? row.satlongitude : data?.longitude);
  const time = number((row || data)?.timestamp) * 1000;
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && time > 0 && time <= now + minute)) return null;
  return {
    lat, lon, time,
    altitude: number(row ? row.sataltitude : data.altitude),
    speed: number(row ? null : data.velocity),
    source: row ? 'N2YO' : 'Where the ISS at?',
  };
}

export function isCurrent(point, now) {
  return !!point && now - point.time <= 90000 && point.time <= now + minute;
}

export function forecast(row, start, satellite, now, lookback = 0) {
  return predict(row, start, satellite, now, 25544, lookback);
}

export function predict(row, start, satellite, now, id, lookback=0, ahead=90) {
  const epoch = Date.parse(row?.epoch);
  if (Number(row?.elements?.NORAD_CAT_ID) !== id || !satellite ||
      !(epoch <= now + minute && now - epoch <= 3 * 86400000)) return null;
  try {
    const orbit = satellite.json2satrec(row.elements);
    const track = [];
    for (let i = -lookback; i <= ahead; i++) {
      const time = start + i * minute;
      const date = new Date(time);
      const {position,velocity} = satellite.propagate(orbit, date) || {};
      if (!position) return null;
      const geo = satellite.eciToGeodetic(position, satellite.gstime(date));
      const lat = geo.latitude * degrees, lon = geo.longitude * degrees;
      if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && geo.height > 0)) return null;
      track.push({ time, lat, lon, altitude: geo.height, speed: Math.hypot(velocity.x,velocity.y,velocity.z) });
    }
    return track;
  } catch {
    return null;
  }
}

// Interpolate at the date line so a short crossing never draws across the world.
export function segments(track) {
  const lines = [];
  let line = [];
  for (const point of track) {
    const prev = line.at(-1);
    if (prev && Math.abs(point.lon - prev.lon) > 180) {
      const edge = prev.lon > 0 ? 180 : -180;
      const distance = point.lon + 2 * edge - prev.lon;
      const fraction = distance ? (edge - prev.lon) / distance : 0;
      const lat = prev.lat + (point.lat - prev.lat) * fraction;
      line.push({ lon: edge, lat });
      lines.push(line);
      line = [{ lon: -edge, lat }];
    }
    line.push(point);
  }
  if (line.length) lines.push(line);
  return lines;
}

// Solve sin(altitude) = 0 at each longitude for the geometric terminator.
export function nightBoundary(time, sky) {
  const jd = sky.jde(new Date(time));
  const sun = sky.sunPos(jd);
  const angle = sky.siderealTime(jd, 0) - sun.ra;
  const pole = sun.dec >= 0 ? -90 : 90;
  const edge = [{ lon: -180, lat: pole }];
  for (let lon = -180; lon <= 180; lon++) {
    const cosine = Math.cos(angle + lon / degrees);
    edge.push({ lon, lat: Math.atan(-cosine / Math.tan(sun.dec)) * degrees });
  }
  edge.push({ lon: 180, lat: pole });
  return edge;
}
