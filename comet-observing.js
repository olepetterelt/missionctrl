(() => {
  const anchor = document.querySelector('.page-sub');
  const section = feedElement('section', 'space-data-panel', '');
  const note = feedElement('p', 'space-data-detail', '');
  const list = feedElement('ul', '', '');
  section.append(feedElement('h2', '', 'Where to look for comets'), note, list);
  anchor.after(section);

  const deg = Math.PI / 180;
  const { jde, siderealTime, sunPos, altAz, cometRaDec } = skyMath;
  const directions = ['north','northeast','east','southeast','south','southwest','west','northwest'];
  const formatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
  let current;

  function render() {
    const location = window.SITE_LOC;
    list.replaceChildren();
    spaceData.status(note, current);
    if (!current) return;
    if (!location) {
      note.append(' · Set your location for observing directions.');
      return;
    }
    note.append(' · Highest computed altitude during dark hours in the next 24 hours. A position above the horizon does not indicate brightness or visibility.');
    const samples = [];
    const now = Date.now();
    for (let time = now; time <= now + 86400000; time += 15 * 60000) {
      const jd = jde(new Date(time));
      const lst = siderealTime(jd, location.lon);
      const latitude = location.lat * deg;
      const sun = sunPos(jd);
      if (altAz(sun.ra, sun.dec, lst, latitude).alt < -12 * deg) samples.push({ time, jd, lst, latitude });
    }
    const entries = current.data.flatMap(row => {
      const jdNow = jde(new Date(now));
      if (Math.abs(row.epoch - jdNow) > 180 || !row.orbit?.every(Number.isFinite) ||
          Math.abs(row.orbit[5] - jdNow) > 180) return [];
      let best;
      for (const sample of samples) {
        const position = cometRaDec(sample.jd, row.orbit);
        if (!position) continue;
        const look = altAz(position.ra, position.dec, sample.lst, sample.latitude);
        if (look.alt >= 15 * deg && (!best || look.alt > best.alt)) best = { ...look, time: sample.time };
      }
      return best ? [{ name: row.name, ...best }] : [];
    }).sort((a, b) => b.alt - a.alt).slice(0, 5);
    list.append(...entries.map(row => spaceData.item(row.name, 'Around ' + formatter.format(row.time) +
      ' · Face ' + directions[Math.round(row.az / deg / 45) % 8] + ' · look ' + Math.round(row.alt / deg) + '° up')));
    if (!entries.length) list.append(spaceData.item('No comet directions available for the current observing window', ''));
  }

  const previous = window.onLocationReady;
  window.onLocationReady = location => {
    previous?.(location);
    render();
  };
  spaceData.watch('comets', 1440, payload => { current = payload; render(); });
  setInterval(() => { if (!document.hidden) render(); }, 15 * 60000);
})();
