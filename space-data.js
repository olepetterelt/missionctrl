(() => {
  const storedFor = 7 * 86400000;
  const launchFeeds = new Set(['crew','events','launches','launchHistory','starship','artemis','reentry','stationStatus']);
  const snapshots = new Map();
  const inFlight = new Map();

  function saved(name) {
    if (!snapshots.has(name)) {
      try {
        const value = JSON.parse(localStorage.getItem('missionctrl-data-v1-' + name));
        if (value && Number.isFinite(value.updatedAt) && value.data != null && value.updatedAt <= Date.now() + 60000 && Date.now() - value.updatedAt < storedFor) snapshots.set(name, value);
      } catch {}
    }
    const previous = snapshots.get(name);
    return previous && Date.now() - previous.updatedAt < storedFor ? previous : null;
  }

  // Only the operations views need these groups. Other pages keep their
  // single-feed requests. Late-loading panels share the same completed read.
  const groups=new Map();
  function grouped(){
    const page=document.body?.dataset?.page;
    return page==='dashboard'||page==='artemis-live';
  }
  function bundle(endpoint,key){
    const path=endpoint+'?feed='+key;
    const existing=groups.get(path);
    if(existing&&Date.now()<existing.until)return existing.promise;
    const entry={until:Infinity};
    entry.promise=(async()=>{
      try{
        const response=await fetch(path,{signal:AbortSignal.timeout(16000)});
        if(!response.ok)throw Error('Group unavailable');
        const result=await response.json();
        // Allow scripts loaded in different phases to join this read.
        entry.until=Date.now()+30000;
        return result;
      }catch{
        entry.until=Date.now()+30000;
        return null;
      }
    })();
    groups.set(path,entry);
    return entry.promise;
  }
  const pairs={artemis:'dispatches',lunar:'dispatches',science:'headlines',esa:'headlines',
    curiosity:'roverPhotos',perseverance:'roverPhotos'};
  async function publication(name,format='text'){
    if(grouped()&&Object.hasOwn(pairs,name)){
      const pair=await bundle('/exploration-feed',pairs[name]);
      if(pair){
        if(typeof pair[name]!=='string')throw Error('Publication unavailable');
        return format==='json'?JSON.parse(pair[name]):pair[name];
      }
    }
    const response=await fetch('/exploration-feed?feed='+encodeURIComponent(name),{signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('Publication unavailable');
    return response[format]();
  }
  async function readFeed(name){
    if(grouped()){
      const key=['launches','launchHistory','events','crew','artemis'].includes(name)?'flightDesk':
        ['eclipses','exoplanets','showers'].includes(name)?'almanac':null;
      if(key){
        const data=await bundle('/space-data',key);
        if(data?.[name])return data[name];
        // A failed almanac member already used its upstream retry policy.
        if(key==='almanac'&&data)throw Error('Observation unavailable');
      }
    }
    const response=await fetch('/space-data?feed='+encodeURIComponent(name),{signal:AbortSignal.timeout(16000)});
    if(!response.ok)throw Error('Feed unavailable');
    return response.json();
  }

  async function load(name) {
    if (inFlight.has(name)) return inFlight.get(name);
    const request = (async () => {
      try {
        const value = await readFeed(name);
        const age = Date.now() - value.updatedAt;
        if (!Number.isFinite(value.updatedAt) || age < -60000 || age >= storedFor || value.data == null) throw new Error('Invalid feed');
        if (launchFeeds.has(name) && age > 7200000) value.stale = true;
        const payload = saved(name)?.updatedAt > value.updatedAt ? { ...saved(name), stale: true } : value;
        snapshots.set(name, payload);
        try { localStorage.setItem('missionctrl-data-v1-' + name, JSON.stringify(payload)); } catch {}
        return payload;
      } catch {
        const previous = saved(name);
        return previous ? { ...previous, stale: true } : null;
      }
    })();
    inFlight.set(name, request);
    try { return await request; }
    finally { inFlight.delete(name); }
  }

  function watch(name, minutes, render) {
    // Launch Room publishes all four schedule views together so there is
    // never a moment with a new clock and an old webcast selection.
    const multiple=Array.isArray(name);
    const names=multiple?name:[name];
    let busy=false,due=0,timer,last;
    const result=values=>multiple?Object.fromEntries(names.map((id,i)=>[id,values[i]])):values[0];
    function publish(values){
      names.forEach((id,i)=>{
        const payload=values[i];
        window.dashboardFeeds?.set(id,{time:payload?.updatedAt,stale:payload?.stale,data:payload?.data,recent:payload?.recent});
      });
      if(!last||values.some((v,i)=>v?.updatedAt!==last[i]?.updatedAt||v?.stale!==last[i]?.stale)){
        last=values;
        render(result(values));
      }
    }
    const cached=names.map(saved);
    if(cached.some(Boolean))publish(cached.map(item=>item?{...item,stale:true}:null));
    function schedule(){
      clearTimeout(timer);
      if(!document.hidden&&!busy)timer=setTimeout(refresh,Math.max(0,due-Date.now()));
    }
    async function refresh(){
      if(document.hidden||busy)return;
      if(Date.now()<due)return schedule();
      busy=true;
      try{
        const values=await Promise.all(names.map(load));
        const now=Date.now();
        const period=(typeof minutes==='function'?minutes(result(values),now):minutes)*60000;
        due=now+period;
        values.forEach((payload,i)=>{
          if(!payload||payload.stale)due=Math.min(due,now+15*60000);
          else if(launchFeeds.has(names[i]))due=Math.min(due,payload.updatedAt+7200001);
        });
        publish(values);
      }finally{
        busy=false;
        schedule();
      }
    }
    refresh();
    document.addEventListener('visibilitychange',schedule);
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
      new Date(payload.updatedAt).toISOString().slice(0,16).replace('T',' ') + ' UTC');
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

  window.spaceData = { watch, publication, status, eventDate, eventUpcoming, item, panel };
})();
