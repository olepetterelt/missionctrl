// Only accept missions with a known JPL spacecraft ID. No caller-supplied URLs or dates.
const missions = new Set([499,-9,-21,-211,-231,-31,-32,-43,-61,-64,-74,-76,-79,-82,-85,-95,-98,-110,-111,-112,-113,
  -121,-143,-144,-146,-151,-159,-168,-170,-189,-202,-203,-227,-234,-236,-253,-255]);
const hour = 3600000;

export function lightTimes(text, id) {
  const target = text.match(/Target body name: (.+)/)?.[1];
  if (!target?.includes('('+id+')') || !text.includes('1-way_down_LT')) return null;
  const rows = text.match(/\$\$SOE([\s\S]*?)\$\$EOE/)?.[1].trim().split('\n') || [];
  const seconds = rows.map(line => Number(line.split(',')[3]) * 60);
  return seconds.length===2 && seconds.every(n=>Number.isFinite(n) && n>0) ? seconds : null;
}

export async function onRequestGet({request}) {
  const params = new URL(request.url).searchParams;
  const id = params.has('id') ? Number(params.get('id')) : null;
  if (id!==null && !missions.has(id)) return new Response(null,{status:400});
  const start = Math.floor(Date.now()/hour)*hour;
  const stamp = t=>new Date(t).toISOString().slice(0,16).replace('T',' ');
  const query = new URLSearchParams({
    format:'text', COMMAND:"'"+id+"'", OBJ_DATA:'NO', MAKE_EPHEM:'YES', EPHEM_TYPE:'OBSERVER',
    CENTER:"'500@399'", START_TIME:"'"+stamp(start)+"'", STOP_TIME:"'"+stamp(start+hour)+"'",
    STEP_SIZE:"'1h'", QUANTITIES:"'21'", CSV_FORMAT:'YES'
  });
  const url = id ? 'https://ssd.jpl.nasa.gov/api/horizons.api?'+query.toString().replaceAll('+','%20')
    : 'https://eyes.nasa.gov/dsn/data/dsn.xml';
  try {
    const response = await fetch(url,{signal:AbortSignal.timeout(9000),
      cf:{cacheEverything:true,cacheTtlByStatus:{200:id?3600:30,'201-599':-1}}});
    if (!response.ok) throw new Error();
    const text = await response.text();
    if (id) {
      const seconds = lightTimes(text,id);
      if (!seconds) throw new Error();
      return Response.json({start,seconds},{headers:{'Cache-Control':'public, max-age='+Math.max(0,Math.floor((start+hour-Date.now())/1000))}});
    }
    if (!text.includes('<dsn>') || !text.includes('</dsn>') || text.length>250000) throw new Error();
    // Never serve upstream markup as an executable same-origin document.
    return new Response(text,{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=15','X-Content-Type-Options':'nosniff'}});
  } catch {
    return Response.json({error:'Source unavailable'},{status:502,headers:{'Cache-Control':'no-store'}});
  }
}
