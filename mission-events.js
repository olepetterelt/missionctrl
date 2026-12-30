// Source times are UTC milliseconds. Ignore duplicate reports and out-of-order snapshots.
export function record(events, item) {
  if (!item || !Number.isFinite(item.time) || !item.message ||
      events.some(e=>e.time===item.time && e.source===item.source && e.message===item.message)) return events;
  return [item,...events].sort((a,b)=>b.time-a.time).slice(0,100);
}

export function contacts(doc) {
  const time = Number(doc.querySelector('dsn > timestamp')?.textContent);
  const links = new Map();
  const sites = [];
  let site;
  if (!time || !Number.isFinite(time) || doc.querySelector('parsererror')) return null;
  for (const el of doc.documentElement.children) {
    if (el.tagName==='station') {
      site=el.getAttribute('friendlyName');
      if (site) sites.push(site);
    }
    if (!site || el.tagName!=='dish') continue;
    const dish=el.getAttribute('name');
    for (const signal of el.querySelectorAll('upSignal[active="true"],downSignal[active="true"]')) {
      const name=signal.getAttribute('spacecraft');
      if (!name || ['DSN','DSS','TEST'].includes(name)) continue;
      const key=[site,dish,name].join('/');
      const link=links.get(key) || {key,site,dish,name,id:Number(signal.getAttribute('spacecraftID')),
        bands:new Set(),rx:false,tx:false,rate:0,elevation:el.getAttribute('elevationAngle')};
      const band=signal.getAttribute('band');
      if (band) link.bands.add(band);
      if (signal.tagName==='downSignal') {
        link.rx=true;
        const rate=Number(signal.getAttribute('dataRate'));
        if (Number.isFinite(rate) && rate>0) link.rate+=rate;
      } else link.tx=true;
      links.set(key,link);
    }
  }
  return sites.length===3 ? {time,sites,links:[...links.values()]} : null;
}

export function signalChanges(previous, next) {
  if (previous && next.time<=previous.time) return [];
  if (!previous || next.time-previous.time>180000) {
    return next.sites.map(site=>{
      const names=[...new Set(next.links.filter(link=>link.site===site).map(link=>link.name))];
      return {source:'DSN',time:next.time,message:site+' · '+(names.join(' / ') || 'No active links')};
    });
  }
  const events=[];
  for (const [a,b,verb] of [[previous,next,'No longer active'],[next,previous,'Link active']]) {
    for (const link of a.links) {
      if (!b.links.some(other=>link.key===other.key)) {
        events.push({source:'DSN',time:next.time,message:verb+' · '+link.dish+' / '+link.name+' · '+link.site});
      }
    }
  }
  return events;
}
