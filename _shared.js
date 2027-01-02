const NAV_QUICK_LINKS = [
  {id:'dashboard',   label:'Dashboard',    href:'/'},
  {id:'news',        label:'News',         href:'/news/'},
  {id:'mars-rovers',label:'Mars Rovers',href:'/mars-rovers/'},
  {id:'exoplanets',  label:'Exoplanets',   href:'/exoplanets/'},
];

const NAV_GROUPS = [
  { label: 'Launches & Rockets', pages: [
    {id:'launches',    label:'Launches',     href:'/launches/'},
    {id:'launch-replay',label:'Launch Replay',href:'/launch-replay/'},
    {id:'rockets',     label:'Rockets',      href:'/rockets/'},
  ] },
  { label: 'Missions & Programs', pages: [
    {id:'missions',    label:'Missions',     href:'/missions/'},
    {id:'artemis',     label:'Artemis',      href:'/artemis/'},
    {id:'artemis-live',label:'Artemis Launch Room',href:'/artemis-live/'},
    {id:'artemis-replay',label:'Artemis Replay',href:'/artemis-replay/'},
    {id:'starship',    label:'Starship',     href:'/starship/'},
  ] },
  { label: 'Crew & Orbit', pages: [
    {id:'astronauts',  label:'Astronauts',   href:'/astronauts/'},
    {id:'space-stations',label:'Space Stations',href:'/space-stations/'},
    {id:'satellites',  label:'Satellites',   href:'/satellites/'},
    {id:'earth',label:'Earth Observations',href:'/earth/'},
    {id:'reentry',     label:'Reentry',      href:'/reentry/'},
  ] },
  { label: 'Skywatching', pages: [
    {id:'sky',         label:'Night Sky',    href:'/sky/'},
    {id:'observing-calendar',label:'Observing Calendar',href:'/observing-calendar/'},
    {id:'space-weather',label:'Space Weather',href:'/space-weather/'},
    {id:'aurora',      label:'Aurora',       href:'/aurora/'},
    {id:'eclipses',    label:'Eclipses',     href:'/eclipses/'},
    {id:'moon-planner',label:'Moon Planner',href:'/moon-planner/'},
  ] },
  { label: 'Solar System', pages: [
    {id:'solar-observatory',label:'Solar Observatory',href:'/solar-observatory/'},
    {id:'solar-system',label:'3D Solar System',href:'/solar-system/'},
    {id:'moons',label:'Moon Explorer',href:'/moons/'},
    {id:'planets',     label:'Planets',      href:'/planets/'},
    {id:'near-earth-objects',label:'Near-Earth Objects',href:'/near-earth-objects/'},
    {id:'comets',      label:'Comets',       href:'/comets/'},
    {id:'mars',        label:'Mars Weather', href:'/mars/'},
  ] },
  { label: 'History & Agencies', pages: [
    {id:'timeline',    label:'Timeline',     href:'/timeline/'},
    {id:'history',     label:'This Day',     href:'/history/'},
    {id:'agencies',    label:'Agencies',     href:'/agencies/'},
  ] },
];

const NAV_CSS = `
#site-nav {
  position: sticky; top: 0; z-index: 1000;
  background: rgba(11,13,18,0.97);
  border-bottom: 1px solid rgba(255,255,255,0.07);
}
.nav-inner {
  max-width: 2000px; margin: 0 auto;
  display: flex; align-items: center;
  padding: 0 16px; height: 48px; gap: 0;
}
.nav-logo {
  display: flex; align-items: center; gap: 6px;
  text-decoration: none; margin-right: 16px; flex-shrink: 0;
}
.nav-logo-icon { color: #4a9eff; font-size: 16px; }
.nav-logo-text { color: #dde1ed; font-size: 13px; font-weight: 600; letter-spacing: .1em; }
.nav-logo-sub  { color: #4a9eff; font-size: 13px; font-weight: 600; letter-spacing: .1em; }
.nav-rovers {
  flex: 0 0 auto; color: #a0a9bd; font-size: 11px; font-weight: 500;
  text-decoration: none; padding: 5px 9px; border-radius: 5px; white-space: nowrap;
}
.nav-rovers:hover, .nav-rovers.active { color: #4a9eff; background: rgba(74,158,255,.1); }
#site-nav :focus-visible, #nav-pages :focus-visible {
  outline: 2px solid #4a9eff; outline-offset: -2px;
}
.nav-right {
  display: flex; align-items: center; gap: 8px;
  flex-shrink: 0; margin-left: 10px;
}
.nav-dot {
  width: 5px; height: 5px; border-radius: 50%;
  background: #2ed47a; box-shadow: 0 0 5px #2ed47a;
  animation: npulse 2s infinite;
}
@keyframes npulse { 0%,100%{opacity:1} 50%{opacity:.3} }
.nav-clock { font-family: 'Courier New',monospace; font-size: 11px; color: #5a5f72; }
.nav-loc-btn {
  font-size: 10px; color: #5a5f72; cursor: pointer;
  padding: 3px 8px; border-radius: 4px;
  border: 1px solid rgba(255,255,255,0.06);
  transition: all .15s; white-space: nowrap; max-width: 140px;
  overflow: hidden; text-overflow: ellipsis;
}
.nav-loc-btn:hover { color: #dde1ed; border-color: rgba(255,255,255,0.14); }

/* Space weather alert banner */
#sw-alert {
  display: none; background: rgba(232,64,64,0.12);
  border-bottom: 1px solid rgba(232,64,64,0.3);
  padding: 6px 16px; text-align: center; font-size: 12px;
  color: #ffbb98; text-decoration:none; cursor: pointer;
}
#sw-alert.visible { display: block; }
#sw-alert:hover { background: rgba(232,64,64,0.18); }

/* Location overlay */
#loc-overlay {
  display: none; position: fixed; inset: 0;
  background: rgba(0,0,0,0.7); z-index: 2000;
  align-items: center; justify-content: center;
}
#loc-overlay.open { display: flex; }
#loc-box {
  background: #111318; border: 1px solid rgba(255,255,255,0.12);
  border-radius: 12px; padding: 24px; width: 380px; max-width: 90vw;
}
#loc-title { font-size: 15px; font-weight: 500; margin-bottom: 4px; color: #dde1ed; }
#loc-sub { font-size: 12px; color: #8890a4; margin-bottom: 16px; line-height: 1.5; }
#loc-input {
  width: 100%; background: #0b0d12; border: 1px solid rgba(255,255,255,0.1);
  border-radius: 7px; padding: 10px 12px; color: #dde1ed; font-size: 13px;
  outline: none; margin-bottom: 8px; box-sizing: border-box;
  transition: border-color .15s;
}
#loc-input:focus { border-color: #4a9eff; }
#loc-input::placeholder { color: #5a5f72; }
#loc-error { font-size: 11px; color: #e84040; margin-bottom: 8px; min-height: 14px; }
#loc-buttons { display: flex; gap: 8px; }
#loc-search-btn {
  flex: 1; background: #4a9eff; border: none; border-radius: 7px;
  padding: 9px; color: #fff; font-size: 13px; font-weight: 500;
  cursor: pointer; transition: background .15s;
}
#loc-search-btn:hover { background: #3a8eef; }
#loc-search-btn:disabled { background: #2a3a5a; color: #5a5f72; cursor: default; }
#loc-gps-btn {
  background: #1e2230; border: 1px solid rgba(255,255,255,0.08);
  border-radius: 7px; padding: 9px 12px; color: #8890a4; font-size: 12px;
  cursor: pointer; transition: all .15s; white-space: nowrap;
}
#loc-gps-btn:hover { color: #dde1ed; border-color: rgba(255,255,255,0.16); }
#loc-suggestions {
  margin-top: 4px; background: #0b0d12;
  border: 1px solid rgba(255,255,255,0.08); border-radius: 7px;
  overflow: hidden; display: none;
}
.loc-suggestion {
  padding: 9px 12px; font-size: 12px; color: #8890a4;
  cursor: pointer; border-bottom: 1px solid rgba(255,255,255,0.05);
  transition: background .1s;
}
.loc-suggestion:last-child { border-bottom: none; }
.loc-suggestion:hover { background: rgba(255,255,255,0.04); color: #dde1ed; }
`;

const DRAWER_CSS = `
.nav-hamburger, .nav-drawer-close {
  display: grid; place-items: center; flex: 0 0 auto;
  width: 36px; height: 36px; padding: 0;
  background: transparent; border: 1px solid transparent;
  border-radius: 6px; color: #a0a9bd; cursor: pointer;
}
.nav-hamburger { margin-right: 5px; }
.nav-hamburger:hover, .nav-drawer-close:hover {
  color: #dde1ed; background: #1b202b; border-color: #303746;
}
.nav-hamburger svg, .nav-drawer-close svg { width: 18px; height: 18px; }
.nav-right { margin-left: auto; }
#nav-pages {
  inset: 0 auto 0 0; margin: 0; padding: 0; box-sizing: border-box;
  width: min(340px, 100%); height: 100vh; height: 100dvh; max-width: none; max-height: none;
  color: #dde1ed; background: #111318; border: 0; border-right: 1px solid #2b303b;
  box-shadow: 12px 0 36px rgba(0,0,0,.32); overflow: hidden;
}
#nav-pages[open] { display: flex; flex-direction: column; }
#nav-pages::backdrop { background: rgba(3,5,9,.6); }
html:has(#nav-pages[open]) { overflow: hidden; }
.nav-drawer-heading {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 16px; border-bottom: 1px solid #262b35;
}
.nav-drawer-heading h2 { margin: 0; font-size: 16px; font-weight: 600; }
.nav-drawer-links { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 10px 12px 20px; }
.nav-drawer-group + .nav-drawer-group { border-top: 1px solid #262b35; }
.nav-drawer-group summary {
  list-style: none; display: flex; justify-content: space-between; align-items: center;
  min-height: 44px; padding: 0 10px; border-radius: 6px;
  cursor: pointer; color: #b4bdd1; font-size: 13px; font-weight: 600;
}
.nav-drawer-group summary::-webkit-details-marker { display: none; }
.nav-drawer-group summary::after {
  content: ''; width: 6px; height: 6px; margin-right: 3px;
  border: solid currentColor; border-width: 0 1px 1px 0; transform: rotate(45deg);
}
.nav-drawer-group[open] summary::after { transform: rotate(225deg); }
.nav-drawer-group summary:hover { background: #1b202b; color: #dde1ed; }
.nav-drawer-group ul { list-style: none; padding: 0 0 6px 8px; margin: 0; }
.nav-drawer-link {
  display: block; padding: 9px 10px; border-radius: 6px;
  color: #a0a9bd; font-size: 13px; text-decoration: none;
}
.nav-drawer-link:hover { color: #dde1ed; background: #1b202b; }
.nav-drawer-link[aria-current="page"] { color: #78b9ff; background: #192638; }
@media (max-width: 768px) {
  .nav-clock { display: none; }
  .nav-right { flex: 0 1 auto; min-width: 0; }
  .nav-loc-btn { min-width: 0; max-width: 100px; font-size: 9px; }
}
@media (max-width: 360px) {
  .nav-inner { padding: 0 8px; }
  .nav-logo { margin-right: 4px; gap: 4px; }
  .nav-logo-text, .nav-logo-sub { font-size: 11px; }
  .nav-rovers { padding-inline: 5px; }
  .nav-right .nav-dot { display: none; }
}
@media (max-width: 300px) {
  .nav-logo { gap: 2px; }
  .nav-logo-text, .nav-logo-sub { font-size: 9px; }
  .nav-hamburger { width: 28px; }
}
`;

const TOP_MENU_CSS = `
.nav-top-links { display: none; }
.nav-top-links a, .nav-top-links summary {
  color: #b4bdd1; text-decoration: none; font-size: 11px; font-weight: 550;
  white-space: nowrap; border-radius: 5px; padding: 7px 5px;
}
.nav-top-links a:hover, .nav-top-links summary:hover,
.nav-top-links [aria-current="page"], .nav-top-links .nav-active > summary {
  color: #85beff; background: #182536;
}
.nav-top-group { position: relative; }
.nav-top-group summary { cursor: pointer; list-style: none; }
.nav-top-group summary::-webkit-details-marker { display: none; }
.nav-top-group summary::after { content: '⌄'; color: #8890a4; margin-left: 4px; }
.nav-top-group[open] summary::after { content: '⌃'; }
.nav-top-group ul {
  position: absolute; left: 0; top: calc(100% + 6px); min-width: 155px;
  padding: 6px; margin: 0; list-style: none;
  box-sizing: border-box; border: 1px solid #2b3443; border-radius: 8px;
  background: #111720; box-shadow: 0 10px 22px #0007;
  max-height: calc(100dvh - 60px); overflow-y: auto;
}
.nav-top-group:last-child ul { left: auto; right: 0; }
.nav-top-group li a { display: block; padding: 8px 10px; font-size: 12px; }
.nav-drawer-quick {
  display: grid; grid-template-columns: 1fr 1fr; gap: 4px;
  margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #262b35;
}
@media (min-width: 1360px) {
  .nav-top-links { display: flex; align-items: center; gap: 1px; }
  .nav-loc-btn { max-width: 84px; }
  .nav-hamburger, .nav-rovers { display: none; }
}
`;

window.SITE_LOC = null;

function openLocOverlay() {
  document.getElementById('loc-overlay').classList.add('open');
  setTimeout(() => document.getElementById('loc-input').focus(), 100);
}
function closeLocOverlay() {
  document.getElementById('loc-overlay').classList.remove('open');
}

function setLocation(lat, lon, name) {
  window.SITE_LOC = { lat, lon, name };
  try {localStorage.setItem('mc_location', JSON.stringify(window.SITE_LOC));} catch {}
  document.getElementById('nav-loc-btn').textContent = '📍 ' + name;
  closeLocOverlay();
  if (window.onLocationReady) window.onLocationReady(window.SITE_LOC);
}

async function searchLocation() {
  const query = document.getElementById('loc-input').value.trim();
  if (!query) return;
  const btn = document.getElementById('loc-search-btn');
  const err = document.getElementById('loc-error');
  const sug = document.getElementById('loc-suggestions');
  btn.disabled = true; btn.textContent = 'Searching...';
  err.textContent = ''; sug.style.display = 'none';
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=4&addressdetails=1`, {headers:{'Accept-Language':'en'}});
    const results = await r.json();
    if (!results.length) {
      err.textContent = 'No results found. Try a different search.';
    } else if (results.length === 1) {
      const res = results[0];
      const name = res.address?.city || res.address?.town || res.address?.village || res.display_name.split(',')[0];
      setLocation(parseFloat(res.lat), parseFloat(res.lon), name);
    } else {
      sug.style.display = 'block'; sug.innerHTML = '';
      results.forEach(res => {
        const name = res.address?.city || res.address?.town || res.address?.village || res.display_name.split(',')[0];
        const country = res.address?.country || '';
        const div = document.createElement('div');
        div.className = 'loc-suggestion';
        div.textContent = res.display_name.split(',').slice(0,3).join(', ');
        div.onclick = () => setLocation(parseFloat(res.lat), parseFloat(res.lon), name + (country ? ', ' + country : ''));
        sug.appendChild(div);
      });
    }
  } catch(e) { err.textContent = 'Search failed. Check your connection.'; }
  btn.disabled = false; btn.textContent = 'Search';
}

function tryGPS() {
  if (!navigator.geolocation) { document.getElementById('loc-error').textContent = 'GPS not available.'; return; }
  const btn = document.getElementById('loc-gps-btn');
  btn.textContent = 'Locating...';
  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude: lat, longitude: lon } = pos.coords;
      fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`)
        .then(r => r.json())
        .then(d => {
          const name = d.address?.city || d.address?.town || d.address?.village || 'Your location';
          setLocation(lat, lon, name);
        }).catch(() => setLocation(lat, lon, `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`));
      btn.textContent = 'Use GPS';
    },
    () => { document.getElementById('loc-error').textContent = 'GPS access denied.'; btn.textContent = 'Use GPS'; }
  );
}

function resetLocation() { try{localStorage.removeItem('mc_location');}catch{} window.SITE_LOC = null; location.reload(); }

function navPageLink(item, page, className = '') {
  return `<a class="${className}" href="${item.href}"${item.id === page ? ' aria-current="page"' : ''}>${item.label}</a>`;
}

function topNavLinks(page) {
  const direct = NAV_QUICK_LINKS.map(item => navPageLink(item, page)).join('');
  const groups = NAV_GROUPS.map(group => `<details name="top-menu-group" class="nav-top-group${group.pages.some(item => item.id === page) ? ' nav-active' : ''}">
    <summary>${group.label}</summary>
    <ul>${group.pages.map(item => `<li>${navPageLink(item, page)}</li>`).join('')}</ul>
  </details>`).join('');
  return `<div class="nav-top-links">${direct}${groups}</div>`;
}

function wireTopNav(nav) {
  document.addEventListener('click', event => {
    const open = nav.querySelector('.nav-top-group[open]');
    if (open && !open.contains(event.target)) open.open = false;
  });
  document.addEventListener('keydown', event => {
    const open = nav.querySelector('.nav-top-group[open]');
    if (event.key === 'Escape' && open) {
      open.open = false;
      open.querySelector('summary').focus();
    }
  });
  matchMedia('(min-width: 1360px)').addEventListener('change', event => {
    const open = nav.querySelector('.nav-top-group[open]');
    if (open) open.open = false;
    const drawer = document.getElementById('nav-pages');
    if (event.matches && drawer.open) drawer.close();
  });
}

function installNavDrawer(nav, page) {
  const drawer = document.createElement('dialog');
  drawer.id = 'nav-pages';
  drawer.setAttribute('aria-labelledby', 'nav-drawer-title');
  drawer.innerHTML = `<div class="nav-drawer-heading">
    <h2 id="nav-drawer-title">Menu</h2>
    <button type="button" class="nav-drawer-close" aria-label="Close menu" autofocus>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
    </button>
  </div>
  <nav class="nav-drawer-links" aria-label="Site pages">
    <div class="nav-drawer-quick">${NAV_QUICK_LINKS.map(item => navPageLink(item, page, 'nav-drawer-link')).join('')}</div>
    ${NAV_GROUPS.map(group => `<details class="nav-drawer-group" name="nav-category"${group.pages.some(item => item.id === (page || 'dashboard')) ? ' open' : ''}>
        <summary>${group.label}</summary>
        <ul>${group.pages.map(item => `<li><a class="nav-drawer-link" href="${item.href}"${item.id === page ? ' aria-current="page"' : ''}>${item.label}</a></li>`).join('')}</ul>
      </details>`).join('')}
  </nav>`;
  document.body.appendChild(drawer);

  const button = nav.querySelector('.nav-hamburger');
  button.addEventListener('click', () => {
    drawer.showModal();
    button.setAttribute('aria-expanded', 'true');
  });
  drawer.querySelector('.nav-drawer-close').addEventListener('click', () => drawer.close());
  drawer.addEventListener('click', event => {
    if (event.target === drawer) {
      const bounds = drawer.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX >= bounds.right ||
          event.clientY < bounds.top || event.clientY >= bounds.bottom) drawer.close();
    }
  });
  drawer.addEventListener('close', () => {
    button.setAttribute('aria-expanded', 'false');
    button.focus();
  });
}

// Space weather alert check
async function checkSpaceWeather() {
  const banner=document.getElementById('sw-alert');
  if(!banner||document.hidden)return;
  let text='';
  try {
    const {currentScales,alertText}=await import('/space-weather/data.js');
    text=alertText((await currentScales())[0]);
  } catch {}
  banner.textContent=text;
  banner.classList.toggle('visible',!!text);
}

function injectNav() {
  const style = document.createElement('style');
  style.textContent = NAV_CSS + DRAWER_CSS + TOP_MENU_CSS;
  document.head.appendChild(style);

  const page = document.body.dataset.page || '';

  if(page){
    NAV_GROUPS.find(group=>group.label==='Solar System').pages.push(
      {id:'atlas',label:'Moon & Mars Atlas',href:'/atlas/'},
      {id:'orbit-lab',label:'Orbit Lab',href:'/orbit-lab/'}
    );
    NAV_GROUPS.find(group=>group.label==='Missions & Programs').pages.push(
      {id:'radar',label:'Deep Space Radar',href:'/radar/'},
      {id:'deep-space',label:'Deep Space Network',href:'/deep-space/'}
    );
  }

  // Alert banner
  const alert = document.createElement('a');
  alert.href='/space-weather/';
  alert.id = 'sw-alert';
  document.body.insertBefore(alert, document.body.firstChild);

  // Nav
  const nav = document.createElement('nav');
  nav.id = 'site-nav';
  nav.innerHTML = `<div class="nav-inner">
    <a class="nav-logo" href="/">
      <span class="nav-logo-icon">⬡</span>
      <span class="nav-logo-text">MISSION</span><span class="nav-logo-sub">CTRL.NO</span>
    </a>
    <button class="nav-hamburger" id="nav-hamburger" type="button" aria-label="Open menu" aria-haspopup="dialog" aria-controls="nav-pages" aria-expanded="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
    </button>
    <a href="/mars-rovers/" class="nav-link nav-rovers${page === 'mars-rovers' ? ' active' : ''}"${page === 'mars-rovers' ? ' aria-current="page"' : ''}>Mars Rovers</a>
    ${topNavLinks(page)}
    <div class="nav-right">
      <span class="nav-dot"></span>
      <span class="nav-clock" id="nav-clock">--:--:-- UTC</span>
      <span class="nav-loc-btn" id="nav-loc-btn" onclick="openLocOverlay()">📍 Set location</span>
    </div>
  </div>`;
  alert.after(nav);
  installNavDrawer(nav, page);
  wireTopNav(nav);
  if(page) {
    const pages=[...NAV_QUICK_LINKS,...NAV_GROUPS.flatMap(group=>group.pages)];
    import('/labs/find.js').then(module=>module.install(nav,pages,page)).catch(()=>{});
  }

  // Location overlay
  const overlay = document.createElement('div');
  overlay.id = 'loc-overlay';
  overlay.innerHTML = `<div id="loc-box">
    <div id="loc-title">Set your location</div>
    <div id="loc-sub">Enter a city, address or postal code. Used for ISS passes, aurora visibility, night sky and comet tracking.</div>
    <input id="loc-input" type="text" placeholder="e.g. Jessheim, Oslo, 2050..." autocomplete="off" onkeydown="if(event.key==='Enter')searchLocation()">
    <div id="loc-error"></div>
    <div id="loc-suggestions"></div>
    <div id="loc-buttons">
      <button id="loc-search-btn" onclick="searchLocation()">Search</button>
      <button id="loc-gps-btn" onclick="tryGPS()">Use GPS</button>
      <button onclick="closeLocOverlay()" style="background:#1e2230;border:1px solid rgba(255,255,255,0.08);border-radius:7px;padding:9px 12px;color:#8890a4;font-size:12px;cursor:pointer;">Cancel</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);

  // Clock
  function tickNav() {
    const n = new Date(), p = x => String(x).padStart(2, '0');
    document.getElementById('nav-clock').textContent = `${p(n.getUTCHours())}:${p(n.getUTCMinutes())}:${p(n.getUTCSeconds())} UTC`;
  }
  setInterval(tickNav, 1000); tickNav();

  // Space weather check every 5 min
  checkSpaceWeather();
  setInterval(checkSpaceWeather, 300000);
  document.addEventListener('visibilitychange',checkSpaceWeather);

  // Restore saved location
  let stored;
  try{stored=localStorage.getItem('mc_location');}catch{}
  if (stored) {
    try {
      const loc=JSON.parse(stored);
      if(!Number.isFinite(loc?.lat)||!Number.isFinite(loc?.lon)||Math.abs(loc.lat)>90||Math.abs(loc.lon)>180)throw Error();
      window.SITE_LOC = loc;
      document.getElementById('nav-loc-btn').textContent = '📍 ' + (window.SITE_LOC.name || 'Saved location');
      if (window.onLocationReady) setTimeout(() => window.onLocationReady(window.SITE_LOC), 0);
    } catch(e) { window.SITE_LOC=null; }
  }
}

document.addEventListener('DOMContentLoaded', injectNav);
