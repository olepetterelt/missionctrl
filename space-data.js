(() => {
  const storedFor = 7 * 86400000;
  const snapshots = new Map();
  const inFlight = new Map();

  function saved(name) {
    if (!snapshots.has(name)) {
      try {
        const value = JSON.parse(localStorage.getItem('missionctrl-data-v1-' + name));
        if (value && Date.now() - value.updatedAt < storedFor) snapshots.set(name, value);
      } catch {}
    }
    const previous = snapshots.get(name);
    return previous && Date.now() - previous.updatedAt < storedFor ? previous : null;
  }

  async function load(name) {
    if (inFlight.has(name)) return inFlight.get(name);
    const request = (async () => {
      try {
        const response = await fetch('/space-data?feed=' + encodeURIComponent(name), {
          signal: AbortSignal.timeout(16000),
        });
        if (!response.ok) throw new Error('Feed unavailable');
        const value = await response.json();
        if (!Number.isFinite(value.updatedAt) || value.data == null) throw new Error('Invalid feed');
        const payload = saved(name)?.updatedAt > value.updatedAt ? { ...saved(name), stale: true } : value;
        snapshots.set(name, payload);
        try { localStorage.setItem('missionctrl-data-v1-' + name, JSON.stringify(payload)); } catch {}
        return payload;
      } catch {
        const previous = saved(name);
        return previous ? { ...previous, stale: true } : null;
      } finally {
        inFlight.delete(name);
      }
    })();
    inFlight.set(name, request);
    return request;
  }

  function watch(name, minutes, render) {
    let busy = false;
    let checkedAt = 0;
    let last = saved(name);
    if (last) render({ ...last, stale: true });
    async function refresh() {
      if (document.hidden || busy || Date.now() - checkedAt < minutes * 60000) return;
      busy = true;
      try {
        const payload = await load(name);
        if (payload?.updatedAt !== last?.updatedAt || payload?.stale !== last?.stale || !checkedAt) {
          render(payload);
          last = payload;
        }
      } finally {
        checkedAt = Date.now();
        busy = false;
      }
    }
    refresh();
    setInterval(refresh, minutes * 60000);
    document.addEventListener('visibilitychange', refresh);
  }

  function status(target, payload) {
    target.replaceChildren();
    target.dataset.freshness = !payload ? 'unavailable' : payload.stale ? 'stale' : 'current';
    if (!payload) {
      target.textContent = 'Source unavailable.';
      return;
    }
    const link = document.createElement('a');
    link.href = payload.url;
    link.textContent = payload.source;
    target.append(link, ' · ' + (payload.stale ? 'Last available ' : 'Checked ') +
      new Date(payload.updatedAt).toLocaleString());
  }

  function eventDate(value, precision) {
    const date = new Date(value);
    if(!Number.isFinite(+date)||value==null)return 'Date to be confirmed';
    if(/^Quarter [1-4]$/.test(precision))return precision+' · '+date.getUTCFullYear();
    if (!['Second', 'Minute', 'Hour', 'Day', 'Month', 'Year'].includes(precision)) return 'Date to be confirmed';
    const options = {
      timeZone: 'UTC', year: 'numeric',
      ...(precision !== 'Year' && { month: 'short' }),
      ...(!['Year', 'Month'].includes(precision) && { day: 'numeric' }),
      ...(precision === 'Minute' || precision === 'Second' ?
        { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' } : {}),
      ...(precision === 'Hour' && { hour: 'numeric', timeZoneName: 'short' }),
    };
    return new Intl.DateTimeFormat('en-GB', options).format(date);
  }

  function eventUpcoming(row) {
    const start = new Date(row.date);
    if(!Number.isFinite(+start)||row.date==null)return false;
    if(/^Quarter [1-4]$/.test(row.precision)){
      return Date.UTC(start.getUTCFullYear(),Number(row.precision.at(-1))*3,1)>Date.now();
    }
    if (['Day', 'Month', 'Year'].includes(row.precision)) {
      start.setUTCHours(0,0,0,0);
      if (row.precision === 'Year') start.setUTCMonth(0, 1);
      if (row.precision === 'Month') start.setUTCDate(1);
      if (row.precision === 'Year') start.setUTCFullYear(start.getUTCFullYear() + 1);
      if (row.precision === 'Month') start.setUTCMonth(start.getUTCMonth() + 1);
      if (row.precision === 'Day') start.setUTCDate(start.getUTCDate() + 1);
    } else {
      start.setTime(Math.max(+start, Date.parse(row.end) || 0));
    }
    return +start > Date.now();
  }

  function item(name, detail, url) {
    const row = document.createElement('li');
    const link = url && feedLink(url);
    const title = feedElement(link ? 'a' : 'strong', '', name);
    if (link) title.href = link;
    row.append(title, feedElement('div', 'space-data-detail', detail));
    return row;
  }

  function panel(target, title, feed, minutes, format) {
    const card = feedElement('section', 'space-data-panel', '');
    const heading = feedElement('h2', '', title);
    const note = feedElement('p', 'space-data-detail', 'Loading…');
    const list = feedElement('ul', '', '');
    const more = document.createElement('details');
    more.className = 'space-data-more';
    more.hidden = true;
    const summary = feedElement('summary', '', '');
    const remaining = feedElement('ul', '', '');
    more.append(summary, remaining);
    card.append(heading, note, list, more);
    target.after(card);
    watch(feed, minutes, payload => {
      status(note, payload);
      const items = payload ? format(payload.data) : [];
      list.replaceChildren(...items.slice(0, 6));
      remaining.replaceChildren(...items.slice(6));
      more.hidden = items.length <= 6;
      summary.textContent = 'Show ' + remaining.childElementCount + ' more';
      if (payload && !items.length) {
        list.append(feedElement('li', 'space-data-detail', 'No matching entries reported.'));
      }
    });
  }

  window.spaceData = { watch, status, eventDate, eventUpcoming, item, panel };
})();
