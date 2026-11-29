(() => {
  const anchor = document.querySelector('.page-sub');
  if (!anchor) return;
  const panel = feedElement('section', 'space-data-panel', '');
  panel.append(feedElement('h2', '', 'Official agency updates'));
  anchor.after(panel);

  for (const [key, name, home] of [
    ['nasa', 'NASA', 'https://www.nasa.gov/'],
    ['jpl', 'NASA Jet Propulsion Laboratory', 'https://www.jpl.nasa.gov/'],
    ['esa', 'European Space Agency', 'https://www.esa.int/'],
  ]) {
    const source = feedElement('div', 'space-data-detail', '');
    const list = feedElement('ul', '', '');
    panel.append(source, list);
    let previous;
    try {
      const saved = JSON.parse(localStorage.getItem('agency-rss-' + key));
      if (saved && Date.now() - saved.updatedAt < 7 * 86400000) previous = saved;
    } catch {}

    function render(payload, stale) {
      spaceData.status(source, payload && { ...payload, stale, source: name, url: home });
      if (!payload) {
        source.textContent = name + ' feed unavailable.';
        list.replaceChildren();
        return;
      }
      list.replaceChildren(...payload.entries.map(entry => spaceData.item(entry.title,
        new Date(entry.date).toISOString().slice(0,10), entry.url)));
    }

    let busy = false;
    async function refresh() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const response = await fetch('/exploration-feed?feed=' + key, { signal: AbortSignal.timeout(12000) });
        if (!response.ok) throw new Error('Feed unavailable');
        const feed = new DOMParser().parseFromString(await response.text(), 'application/xml');
        if (feed.querySelector('parsererror')) throw new Error('Invalid RSS');
        const entries = [...feed.querySelectorAll('channel > item')].flatMap(row => {
          const title = row.querySelector('title')?.textContent.trim();
          const url = feedLink(row.querySelector('link')?.textContent.trim());
          const date = Date.parse(row.querySelector('pubDate')?.textContent);
          return title && url && Number.isFinite(date) ? [{ title, url, date }] : [];
        }).sort((a, b) => b.date - a.date).slice(0, 3);
        if (!entries.length) throw new Error('No agency entries');
        const checked = Number(response.headers.get('X-Source-Checked'));
        previous = { entries, updatedAt: checked > 0 ? checked : Date.now() };
        try { localStorage.setItem('agency-rss-' + key, JSON.stringify(previous)); } catch {}
        render(previous, Date.now() - previous.updatedAt > 2 * 3600000);
      } catch {
        render(previous && Date.now() - previous.updatedAt < 7 * 86400000 ? previous : null, true);
      } finally {
        busy = false;
      }
    }
    render(previous, true);
    refresh();
    setInterval(refresh, 60 * 60000);
  }
})();
