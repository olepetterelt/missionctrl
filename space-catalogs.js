(() => {
  const page = document.body.dataset.page;
  const anchor = document.querySelector('[data-space-data-anchor]') || document.querySelector('.page-header') || document.querySelector('.page-sub') || document.querySelector('.page-title');
  if (!anchor) return;
  const { panel, item, eventDate, eventUpcoming } = spaceData;
  const dated = rows => rows.filter(eventUpcoming).slice(0, 8).map(row =>
    item(row.name, [eventDate(row.date, row.precision), row.type].filter(Boolean).join(' · '), row.url));
  const launches = rows => dated(rows.map(row => ({
    name: row.name, date: row.net, precision: row.net_precision?.name, type: row.status?.name,
    url: row.vid_urls?.[0]?.url || row.url,
  })));

  switch (page) {
    case 'sky':
      panel(anchor, 'Published meteor shower calendars', 'meteorCalendar', 1440, rows => rows.map(row =>
        item(row.edition + ' meteor shower calendar', 'International Meteor Organization · PDF', row.url)));
      break;
    case 'aurora':
      panel(anchor, 'Recent watches, warnings, and alerts', 'alerts', 15, rows => rows.map(row =>
        item(row.summary, new Date(row.issue).toISOString().slice(0,16).replace('T', ' ') + ' UTC · ' + row.code)));
      break;
    case 'eclipses':
      panel(anchor, 'Upcoming eclipses worldwide', 'eclipses', 1440, rows => rows.filter(row =>
        row.date >= new Date().toISOString().slice(0,10)).map(row => {
        const types = { A: 'Annular', T: 'Total', H: 'Hybrid', P: 'Partial', N: 'Penumbral' };
        return item(types[row.type] + ' ' + row.kind + ' eclipse', row.date + ' · Open the map for coverage', row.url);
      }));
      break;
    case 'news':
      panel(anchor, 'ISS photography from the NASA archive', 'images', 1440, rows => rows.map(row =>
        item(row.name, [row.date.slice(0,10), row.credit].filter(Boolean).join(' · '), row.url)));
      break;
    case 'astronauts':
      panel(anchor, 'Crew currently reported in space', 'crew', 30, rows => rows.map(row =>
        item(row.name, [row.station || 'Station unlisted', row.expedition, row.role, row.agency].filter(Boolean).join(' · '), row.url)));
      break;
    case 'comets':
      panel(anchor, 'Comets with recent orbital solutions', 'comets', 1440, rows => rows.slice(0, 12).map(row =>
        item(row.name, 'Perihelion ' + row.perihelion + ' · ' + row.distance.toFixed(2) + ' AU from the Sun')));
      break;
    case 'exoplanets':
      panel(anchor, 'Confirmed planets in the archive', 'exoplanets', 1440, data => [
        item(data.total.toLocaleString() + ' confirmed planets', 'NASA Exoplanet Archive composite catalog'),
        ...data.discoveries.map(row => item(row.name, 'Discovery year ' + row.year + ' · ' + row.star)),
      ]);
      break;
    case 'satellites':
      panel(anchor, 'Orbital elements for selected satellites and station objects', 'stations', 180, rows => rows.map(row =>
        item(row.name, 'NORAD ' + row.id + ' · ' + row.period.toFixed(1) + ' min period · Epoch ' +
          row.epoch.slice(0, 16).replace('T', ' ') + ' UTC',
          'https://celestrak.org/NORAD/elements/gp.php?CATNR=' + row.id + '&FORMAT=json')));
      break;
    case 'reentry':
      panel(anchor, 'Published spacecraft release and reentry events', 'reentry', 180, dated);
      break;
    case 'starship':
    case 'artemis':
      panel(anchor, 'Upcoming launch schedule', page, 60, launches);
      break;
    case 'rockets':
      panel(anchor, 'Vehicles on upcoming launches', 'launches', 60, launches);
      break;
    case 'timeline':
      panel(anchor, 'Recent launch records', 'launchHistory', 180, rows => rows.slice(0, 10).map(row =>
        item(row.name, [eventDate(row.net, row.net_precision?.name), row.status?.name].filter(Boolean).join(' · '), row.url)));
      break;
    case 'history':
      panel(anchor, 'Recently reported atmospheric fireballs', 'fireballs', 360, rows => rows.map(row =>
        item(row.date + ' UTC', [row.latitude, row.longitude, row.energy && row.energy + ' kt estimated energy'].filter(Boolean).join(' · '))));
      break;
  }
})();
