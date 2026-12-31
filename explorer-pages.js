(() => {
  const { watch, status, eventDate, eventUpcoming } = spaceData;
  const number = new Intl.NumberFormat('en-GB');
  const day = 86400000;
  const deg = Math.PI / 180;
  const dateTime = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    timeZone: 'UTC', timeZoneName: 'short',
  });
  const dayLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC',
  });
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

  function plan(row,target,time,notes){
    const action=feedElement('button','explorer-button','Add to journal');
    action.type='button';
    action.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('plan-observation',{detail:{target,time,notes}})));
    row.append(action);return row;
  }

  function observingCalendar() {
    listing('eclipses', 'eclipses', 1440, rows => rows.filter(row => row.peak > Date.now()).slice(0, 4).map(row => {
      const types = { A: 'Annular', T: 'Total', H: 'Hybrid', P: 'Partial', N: 'Penumbral' };
      const name=(types[row.type] || 'Upcoming')+' '+row.kind+' eclipse';
      return plan(entry(name,
        dateTime.format(row.peak) + ' · Approximate global maximum', [['Check the visibility map', row.url]]),name,row.peak,'Global maximum. Check local visibility and use proper solar protection for solar eclipses.');
    }), 'No upcoming eclipses in this catalog.');

    if(!window.SITE_LOC)select('passes-source').textContent='Choose a location to calculate visible ISS passes.';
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
        type: 'passes', id: '25544', lat: location.lat, lon: location.lon, days: '7', minVisibility: '10',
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
        const {visualPasses}=await import('/satellites/visible.js');
        if(controller.signal.aborted)return;
        const passes=visualPasses(record.passes);
        list.replaceChildren(...passes.map(row=>{
          const peak=Number.isFinite(row.maxUTC)&&row.maxUTC>=row.startUTC&&row.maxUTC<=row.endUTC&&Number.isFinite(row.maxAz);
          const note=peak?'Peak '+Math.round(row.maxEl)+'° · '+bearing(row.maxAz)+' · '+dateTime.format(row.maxUTC*1000):
            'Maximum elevation '+Math.round(row.maxEl)+'°';
          return plan(entry((row.ongoing?'In progress · ':'')+dateTime.format(row.startUTC*1000),note),
            'ISS pass',row.startUTC*1000,note);
        }));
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
      list.replaceChildren(...pairs.map(row => plan(entry(row.a + ' and ' + row.b,
        dateTime.format(row.time) + ' · face ' + bearing(row.az) + ' · look ' + Math.round(row.alt) +
        '° up · separation about ' + row.separation.toFixed(1) + '°'),row.a+' and '+row.b,row.time,'Face '+bearing(row.az)+' · elevation '+Math.round(row.alt)+'°')));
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
    'moon-planner': moonPlanner,
  };
  pages[document.body.dataset.page]?.();
})();
