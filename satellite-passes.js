(() => {
  const anchor = document.querySelector('[data-space-data-anchor]') || document.querySelector('.page-sub') || document.querySelector('.page-title');
  if (!anchor) return;

  const section = feedElement('section', 'space-data-panel', '');
  const label = feedElement('label', '', 'Satellite ');
  const select = feedElement('select', '', '');
  const note = feedElement('p', 'space-data-detail', 'Loading orbital data…');
  const list = feedElement('ul', '', '');
  label.append(select);
  section.append(feedElement('h2', '', 'Passes above your horizon'), label, note, list);
  anchor.after(section);

  const deg = Math.PI / 180;
  const directions = ['north','northeast','east','southeast','south','southwest','west','northwest'];
  const direction = azimuth => directions[Math.round(azimuth / deg / 45) % 8];
  let rows = [];
  let payload;

  function predictions(elements, location, now) {
    const orbit = satellite.json2satrec(elements);
    const observer = { latitude: location.lat * deg, longitude: location.lon * deg, height: 0 };
    const passes = [];
    const end = now + 86400000;
    const threshold = 10 * deg;
    let ongoing;
    for (let time = now; time <= end; time += 30000) {
      const date = new Date(time);
      const position = satellite.propagate(orbit, date)?.position;
      if (!position) continue;
      const look = satellite.ecfToLookAngles(observer, satellite.eciToEcf(position, satellite.gstime(date)));
      if (look.elevation >= threshold) {
        ongoing ??= { start: time, bearing: look.azimuth, peak: look.elevation };
        ongoing.peak = Math.max(ongoing.peak, look.elevation);
      } else if (ongoing) {
        passes.push(ongoing);
        ongoing = null;
      }
    }
    return passes;
  }

  function render() {
    const location = window.SITE_LOC;
    const row = rows.find(candidate => String(candidate.id) === select.value);
    const now = Date.now();
    list.replaceChildren();
    if (!row) return;
    spaceData.status(note, payload);
    if (!location) {
      note.append(' · Set your location to see passes.');
      return;
    }
    if (now - Date.parse(row.epoch) > 3 * 86400000) {
      note.append(' · Orbit epoch is too old for a pass prediction.');
      return;
    }
    const passes = predictions(row.elements, location, now);
    note.append(' · Estimated for ' + (location.name || 'selected location') +
      '. These passes clear 10° above the horizon; daylight and Earth’s shadow can hide the satellite.');
    list.append(...passes.slice(0, 6).map(pass => spaceData.item(
      (pass.start === now ? 'In progress' : new Date(pass.start).toLocaleString()) + ' · ' + direction(pass.bearing),
      'Maximum elevation about ' + Math.round(pass.peak / deg) + '°'
    )));
    if (!passes.length) list.append(spaceData.item('No passes above 10° in the next 24 hours', ''));
  }

  select.addEventListener('change', render);
  const previousLocationHandler = window.onLocationReady;
  window.onLocationReady = location => {
    previousLocationHandler?.(location);
    render();
  };
  spaceData.watch('stations', 180, snapshot => {
    const selected = select.value || '25544';
    payload = snapshot;
    rows = snapshot?.data ?? [];
    select.replaceChildren(...rows.map(row => new Option(row.name, row.id)));
    if (rows.some(row => String(row.id) === selected)) select.value = selected;
    spaceData.status(note, snapshot);
    render();
  });
})();
