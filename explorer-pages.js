(() => {
  const { watch, status, eventDate, eventUpcoming } = spaceData;
  const day = 86400000;
  const deg = Math.PI / 180;
  const au = 149597870.7;
  const dateTime = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    timeZone: 'UTC', timeZoneName: 'short',
  });
  const dayLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC',
  });
  const number = new Intl.NumberFormat('en-GB');
  const bearings = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  const bearing = az => bearings[Math.round(((az % 360) + 360) % 360 / 45) % 8];
  const select = id => document.getElementById(id);

  function entry(title, detail, links = []) {
    const row = feedElement('li', '', '');
    row.append(feedElement('strong', '', title));
    if (detail) row.append(feedElement('p', 'explorer-detail', detail));
    const actions = feedElement('div', 'explorer-actions', '');
    for (const [label, value] of links) {
      const url = value && feedLink(value);
      if (!url) continue;
      const anchor = feedElement('a', '', label);
      anchor.href = url;
      actions.append(anchor);
    }
    if (actions.childElementCount) row.append(actions);
    return row;
  }

  function listing(id, feed, interval, render, empty) {
    watch(feed, interval, payload => {
      status(select(id + '-source'), payload);
      const list = select(id + '-entries');
      const items = payload ? render(payload.data) : [];
      list.replaceChildren(...items);
      if (payload && !items.length) list.append(entry(empty, ''));
    });
  }

  function whenLocationChanges(render) {
    const previous = window.onLocationReady;
    const update = location => {
      select('explorer-location').textContent = location.name || 'Selected location';
      render(location);
    };
    window.onLocationReady = location => {
      previous?.(location);
      update(location);
    };
    if (window.SITE_LOC) update(window.SITE_LOC);
  }

  function observingCalendar() {
    listing('eclipses', 'eclipses', 1440, rows => rows.filter(row => row.peak > Date.now()).slice(0, 4).map(row => {
      const types = { A: 'Annular', T: 'Total', H: 'Hybrid', P: 'Partial', N: 'Penumbral' };
      return entry((types[row.type] || 'Upcoming') + ' ' + row.kind + ' eclipse',
        dateTime.format(row.peak) + ' · Approximate global maximum', [['Check the visibility map', row.url]]);
    }), 'No upcoming eclipses in this catalog.');

    listing('meteors', 'meteorCalendar', 1440, rows => {
      const recurring = [
        ['Lyrids', 3, 22], ['Eta Aquariids', 4, 6], ['Perseids', 7, 12], ['Draconids', 9, 8],
        ['Orionids', 9, 21], ['Leonids', 10, 17], ['Geminids', 11, 14], ['Ursids', 11, 22], ['Quadrantids', 0, 3],
      ];
      const now = Date.now();
      const year = new Date(now).getUTCFullYear();
      const upcoming = recurring.map(([name, month, date]) => {
        const thisYear = Date.UTC(year, month, date);
        return { name, date: thisYear + day > now ? thisYear : Date.UTC(year + 1, month, date) };
      }).sort((a, b) => a.date - b.date).slice(0, 3);
      return [
        ...upcoming.map(row => entry(row.name, 'Typical annual peak around ' + dayLabel.format(row.date) + ' · Check the yearly forecast')),
        ...rows.map(row => entry(row.edition + ' meteor shower calendar', 'Published by the International Meteor Organization', [['Open PDF', row.url]])),
      ];
    }, 'The provider has not listed a calendar.');

    let activeRequest;
    const passCache = new Map();
    async function showPasses(location) {
      activeRequest?.abort();
      const controller = new AbortController();
      activeRequest = controller;
      const note = select('passes-source');
      const list = select('passes-entries');
      note.textContent = 'Checking N2YO visible-pass predictions…';
      list.replaceChildren();
      const params = new URLSearchParams({
        type: 'passes', id: '25544', lat: location.lat, lon: location.lon, days: '7', minEl: '10',
      });
      const key = params.toString();
      try {
        let record = passCache.get(key);
        if (!record || Date.now() - record.checked > 1800000) {
          const response = await fetch('/n2yo?' + key, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]) });
          if (!response.ok) throw new Error('Unavailable');
          const data = await response.json();
          if (!Array.isArray(data.passes)) throw new Error('Invalid predictions');
          record = { passes: data.passes, checked: Date.now() };
          passCache.set(key, record);
        }
        if (controller.signal.aborted) return;
        note.textContent = 'N2YO · Predicted passes · Checked ' + dateTime.format(record.checked);
        const passes = record.passes.filter(row => [row.startUTC, row.maxAz, row.maxEl, row.maxUTC].every(Number.isFinite) &&
          row.startUTC * 1000 > Date.now()).sort((a,b) => a.startUTC - b.startUTC);
        list.replaceChildren(...passes.map(row => entry(dateTime.format((row.startVisibility || row.startUTC) * 1000),
          'At peak, face ' + bearing(row.maxAz) + ' · look ' + Math.round(row.maxEl) + '° up · ' + dateTime.format(row.maxUTC * 1000))));
        if (!passes.length) list.append(entry('No predicted visible ISS passes in the next seven days.', ''));
      } catch {
        if (!controller.signal.aborted) note.textContent = 'ISS pass predictions unavailable.';
      }
    }

    whenLocationChanges(location => {
      showPasses(location);
      const now = Date.now();
      const pairs = [];
      for (let offset = 0; offset < 7; offset++) {
        const pair = skyMath.nextPlanetPair(now + offset * day, location.lat, location.lon);
        if (pair && pairs.at(-1)?.time !== pair.time) pairs.push(pair);
      }
      select('pairs-source').textContent = 'Calculated estimates · Planets within 5° above 10° elevation after dusk.';
      const list = select('pairs-entries');
      list.replaceChildren(...pairs.map(row => entry(row.a + ' and ' + row.b,
        dateTime.format(row.time) + ' · face ' + bearing(row.az) + ' · look ' + Math.round(row.alt) +
        '° up · separation about ' + row.separation.toFixed(1) + '°')));
      if (!pairs.length) list.append(entry('No qualifying pairings in the next seven days.', ''));
    });
  }

  function stationPage() {
    const feeds = new Map();
    const names = { iss: /international space station|\biss\b/i, tiangong: /tiangong/i };
    const namesFor = { iss: 'International Space Station', tiangong: 'Tiangong' };
    function render() {
      for (const [id, match] of Object.entries(names)) {
        const station = feeds.get('stationStatus')?.data.find(row => match.test(row.name));
        const list = select(id + '-entries');
        list.replaceChildren();
        const source = select(id + '-source');
        const rows = [];
        for (const [name, label] of [['stationStatus','Dockings'], ['crew','Crew'], ['events','Schedule']]) {
          if (!feeds.has(name)) continue;
          const part = feedElement('span', 'explorer-source', '');
          status(part, feeds.get(name));
          rows.push(label + ' · ', part, document.createElement('br'));
        }
        if (rows.length) source.replaceChildren(...rows);
        list.append(entry('Docked spacecraft', station
          ? number.format(station.docked) + ' reported docked' : 'Current docking count unavailable.',
          station ? [['Station record', station.url]] : []));
        for (const vehicle of station?.vehicles ?? []) {
          list.append(entry(vehicle.name, [vehicle.port, vehicle.mission].filter(Boolean).join(' · '),
            [['Docking record', vehicle.url]]));
        }
        if (station && (station.vehicles?.length ?? 0) < station.docked) {
          list.append(entry('Docking list incomplete', 'The source reports more docked vehicles than it identifies by name.'));
        }
        const crew = feeds.get('crew')?.data.filter(person => match.test(person.station || ''));
        const crewRow = entry('Current crew', !crew ? 'Current roster unavailable.'
          : !crew.length ? 'No crew assignments published for ' + namesFor[id] + '.' : '');
        if (crew?.length) {
          const roster = feedElement('ul', '', '');
          roster.append(...crew.map(person => feedElement('li', '', person.name +
            ([person.role, person.agency].filter(Boolean).length ? ' · ' + [person.role, person.agency].filter(Boolean).join(' · ') : ''))));
          crewRow.append(roster);
        }
        list.append(crewRow);
        const upcoming = feeds.get('events')?.data.filter(row =>
          row.stations?.some(name => match.test(name)) && eventUpcoming(row));
        list.append(entry('Upcoming events', !upcoming ? 'Schedule unavailable.'
          : !upcoming.length ? 'No events published in the current schedule.' : 'Published times can change.'));
        for (const row of upcoming?.slice(0, 6) ?? []) {
          list.append(entry(row.name, [eventDate(row.date, row.precision), row.type].filter(Boolean).join(' · '),
            [['Event details', row.url], ['Webcast', row.webcast]]));
        }
      }
    }
    for (const feed of ['stationStatus', 'crew', 'events']) {
      watch(feed, 30, payload => { feeds.set(feed, payload); render(); });
    }
  }

  function launchReplay() {
    listing('launches', 'launchHistory', 180, rows => rows.map(row => {
      const firstReplay = row.vid_urls?.find(video => feedLink(video.url))?.url;
      const detail = [eventDate(row.net, row.net_precision?.name), row.status?.name || 'Outcome not reported',
        row.mission?.name && 'Payload: ' + row.mission.name].filter(Boolean).join(' · ');
      return entry(row.name, detail, [['Launch details', row.url], ['Watch replay', firstReplay]]);
    }), 'No previous launches reported.');
  }

  function nearEarthObjects() {
    listing('neos', 'approaches', 30, rows => rows
      .map(row => ({ ...row, timestamp: (row.julianDate - 2440587.5) * day }))
      .filter(row => row.timestamp > Date.now() && row.timestamp <= Date.now() + 7 * day)
      .sort((a,b) => a.timestamp - b.timestamp)
      .map(row => entry(row.name,
        dateTime.format(row.timestamp).replace('UTC', 'TDB') + ' · ' +
        number.format(Math.round(row.distance * au)) + ' km · ' + (row.distance * au / 384400).toFixed(2) +
        ' lunar distances' + (row.uncertainty ? ' · Timing uncertainty ' + row.uncertainty : ''),
        [['JPL object record', 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=' + encodeURIComponent(row.name)]])),
    'No close approaches in the published seven-day window.');
  }

  function moonPlanner() {
    const phases = ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon',
      'Waning gibbous', 'Last quarter', 'Waning crescent'];
    const phase = jd => phases[(Math.round((jd - 2451550.1) / 29.53 * 8) % 8 + 8) % 8];
    function update(location) {
      const { jde, moonPos, siderealTime, altAz, crossings } = skyMath;
      const now = Date.now();
      const jd = jde(new Date(now));
      const moon = moonPos(jd);
      const look = altAz(moon.ra, moon.dec, siderealTime(jd, location.lon), location.lat * deg);
      select('moon-now-source').textContent = 'Calculated · ' + dateTime.format(now);
      select('moon-now-entries').replaceChildren(entry(phase(jd), look.alt >= 0
        ? 'Face ' + bearing(look.az / deg) + ' · look ' + Math.round(look.alt / deg) + '° up.'
        : 'The Moon is currently below the horizon.'));
      select('moon-week-source').textContent = 'Estimated horizon crossings · UTC';
      const midnight = Math.floor(now / day) * day;
      const crossing = (label, event, start) => event && event.timestamp < start + day ?
        label + ' ' + dateTime.format(event.timestamp) + ' · ' + bearing(event.azimuth) : 'No ' + label.toLowerCase() + ' on this date';
      const week = Array.from({ length: 7 }, (_, index) => {
        const start = midnight + index * day;
        const { rise, set } = crossings(moonPos, start, location.lat, location.lon);
        return entry(dayLabel.format(start) + ' · ' + phase(jde(new Date(start + day / 2))),
          [crossing('Moonrise', rise, start), crossing('Moonset', set, start)].join(' / '));
      });
      select('moon-week-entries').replaceChildren(...week);
    }
    whenLocationChanges(update);
    setInterval(() => { if (window.SITE_LOC && !document.hidden) update(window.SITE_LOC); }, 60000);
  }

  const pages = {
    'observing-calendar': observingCalendar, 'space-stations': stationPage, 'launch-replay': launchReplay,
    'near-earth-objects': nearEarthObjects, 'moon-planner': moonPlanner,
  };
  pages[document.body.dataset.page]?.();
})();
