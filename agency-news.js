(() => {
  const anchor = document.querySelector('.page-sub');
  const desk = document.querySelector('#science-news');
  if (!anchor && !desk) return;
  const panel = feedElement('section', 'space-data-panel', '');
  panel.append(feedElement('h2', '', 'Official agency updates'));
  if (!desk) anchor.after(panel);

  for (const [key, name, home] of [
    ['nasa', 'NASA', 'https://www.nasa.gov/'],
    ['science', 'NASA Science', 'https://science.nasa.gov/'],
    ['esa', 'European Space Agency', 'https://www.esa.int/'],
  ]) {
    if (desk && key === 'nasa') continue;
    const source = feedElement('div', 'space-data-detail', '');
    const list = feedElement('ul', '', '');
    (desk || panel).append(source, list);
    let previous;
    try {
      const saved = JSON.parse(localStorage.getItem('agency-rss-' + key));
      if (saved && Date.now() - saved.updatedAt < 7 * 86400000) previous = saved;
    } catch {}

    function render(payload, stale) {
      if (desk && list.childElementCount && payload) {
        // Keep the headlines in place while reading. Offer incoming items explicitly.
        if (stale) source.textContent = name + ' · Last available';
        else if (list.dataset.first !== payload.entries[0]?.url) {
          const show = feedElement('button', '', 'Show new stories');
          show.onclick = () => {list.replaceChildren();render(payload,false);};
          source.replaceChildren(name+' ',show);
        } else source.textContent = name;
        return;
      }
      if (desk) source.textContent = name + (stale?' · Last available':'');
      else spaceData.status(source, payload && { ...payload, stale, source: name, url: home });
      if (!payload) {
        source.textContent = name + ' feed unavailable.';
        list.replaceChildren();
        return;
      }
      list.dataset.first = payload.entries[0]?.url;
      list.replaceChildren(...payload.entries.slice(0,desk?2:3).map(entry => spaceData.item(entry.title,
        new Date(entry.date).toISOString().slice(0,10), entry.url)));
    }

    let busy = false;
    async function refresh() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        let xml;
        if(window.spaceData?.publication)xml=await spaceData.publication(key);
        else {
          const response=await fetch('/exploration-feed?feed='+key,{signal:AbortSignal.timeout(12000)});
          if(!response.ok)throw Error('Feed unavailable');
          xml=await response.text();
        }
        // NASA Science sometimes omits the separator between two RSS namespace declarations.
        const rss = key === 'science' ? xml.replace(/<rss\b[^>]*>/i,
          tag => tag.replace(/"(?=xmlns:)/g, '" ')) : xml;
        const feed = new DOMParser().parseFromString(rss, 'application/xml');
        if (feed.querySelector('parsererror')) throw new Error('Invalid RSS');
        const entries = [...feed.querySelectorAll('channel > item')].flatMap(row => {
          const title = row.querySelector('title')?.textContent.trim();
          const url = feedLink(row.querySelector('link')?.textContent.trim());
          const date = Date.parse(row.querySelector('pubDate')?.textContent);
          return title && url && Number.isFinite(date) ? [{ title, url, date }] : [];
        }).sort((a, b) => b.date - a.date).slice(0, 3);
        if (!entries.length) throw new Error('No agency entries');
        previous = { entries, updatedAt: Date.now() };
        try { localStorage.setItem('agency-rss-' + key, JSON.stringify(previous)); } catch {}
        render(previous, false);
      } catch {
        render(previous && Date.now() - previous.updatedAt < 7 * 86400000 ? previous : null, true);
      } finally {
        busy = false;
      }
    }
    render(previous, true);
    refresh();
    setInterval(refresh, 60 * 60000);
    document.addEventListener('visibilitychange', () => {
      if (!previous || Date.now()-previous.updatedAt>=3600000) refresh();
    });
  }
})();
