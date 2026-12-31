import { report, isCurrent, forecast, segments, nightBoundary } from './iss-orbit.js?v=20261230-3';

import {createGlobe} from './globe.js?v=2';

const panel = document.querySelector('.orbit-panel');
panel.innerHTML = `
  <div class="orbit-modes">
    <div class="layers"><button id="sphere" type="button">3D Earth</button><button id="flat" type="button">Ground track</button></div>
    <select aria-label="Follow spacecraft" id="craft"></select>
  </div>
  <div class="globe-view" hidden>
    <div class="globe-stage">
      <canvas id="globe" tabindex="0" role="img" aria-label="3D Earth. Drag or use arrow keys to rotate. Plus and minus change zoom."></canvas>
      <div class="globe-caption"><strong id="target-name"></strong><span id="orbit-id"></span></div>
      <div class="globe-tools layers">
        <button type="button" id="follow">Follow</button>
        <button type="button" aria-label="Zoom in" id="closer">+</button>
        <button type="button" aria-label="Zoom out" id="farther">−</button>
        <button type="button" aria-label="Reset camera" title="Reset camera" id="recenter">⟲</button>
      </div>
      <div id="globe-legend"><span>Past 15 min</span><span>Next 90 min</span></div>
    </div>
    <dl class="flight-data"></dl>
    <div class="orbit-caption stamp"><span id="orbit-time"></span><a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Textures · Solar System Scope</a></div>
  </div>
  <div class="orbit-head">
    <h2><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>ISS ground track</h2>
    <div class="layers">
      <button id="night" type="button" aria-pressed="true">Day / night</button>
      <button id="oval" type="button" aria-pressed="false">Aurora</button>
    </div>
  </div>
  <div class="earth">
    <canvas id="map-canvas" role="img" aria-label="World map with the International Space Station ground track"></canvas>
    <div class="track-key" hidden>
      <span>Past 15 min</span><span class="ahead">Next 90 min</span><span class="end">End</span>
    </div>
    <div class="station-marker" hidden aria-hidden="true">
      <svg viewBox="0 0 40 32"><g transform="rotate(-28 20 16)" stroke="#082034" stroke-width="1.4" fill="#cceaff">
        <path d="M3 14h34v4H3z"/><rect x="16" y="8" width="8" height="16" rx="2" fill="white"/>
        <path d="M4 6h9v20H4zM27 6h9v20h-9z" fill="#71c0ff"/>
        <path d="M4 12h9M4 19h9M27 12h9M27 19h9" stroke-width="1"/>
      </g></svg><b>ISS</b>
    </div>
  </div>
  <div id="oval-info" class="stamp" role="status" hidden></div>
  <div class="orbit-readout">
    <span id="position-type">Locating ISS…</span><span id="position-text"></span>
  </div>
  <div class="timeline-controls" hidden>
    <button type="button" id="now">Now</button>
    <input type="range" min="0" max="90" value="0" aria-label="Minutes ahead of now" id="minutes">
    <span>+90 min</span>
  </div>
  <div class="orbit-caption stamp"><span id="track-state">Checking orbital data…</span><span id="observer"></span></div>`;

const byId = id => document.getElementById(id);
const canvas = byId('map-canvas'), ctx = canvas.getContext('2d');
const globe = createGlobe(panel);
const marker = panel.querySelector('.station-marker');
const slider = byId('minutes'), layers = byId('oval');
const land = new Image();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const paused = () => document.body.classList.contains('paused');
const on = button => button.getAttribute('aria-pressed') === 'true';
const stamp = ms => new Date(ms).toISOString().slice(11,19) + ' UTC';
const dateStamp = ms => new Date(ms).toISOString().slice(0,16).replace('T',' ') + ' UTC';
const coord = (n, signs) => Math.abs(n).toFixed(2) + '°' + signs[Number(n < 0)];
const coords = p => coord(p.lat,'NS') + '  ' + coord(p.lon,'EW');
const km = p => Number.isFinite(p?.altitude) ? p.altitude.toFixed(1) + ' km' : '—';
const lookback = 15;
let latest, station, snapshot, track, trail, aurora, auroraTime, issueTime;
let base = Date.now(), failed = false, busy = false, checking = true;
let width, height;
const x = lon => (lon + 180) * width / 360;
const y = lat => (90 - lat) * height / 180;

function path(points) {
  ctx.beginPath();
  for (const p of points) ctx.lineTo(x(p.lon), y(p.lat));
}

function drawTrack(offset) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([5,6]);
  ctx.strokeStyle = '#b4cde2ac';
  const past = segments(trail);
  for (const line of past) { path(line); ctx.stroke(); }

  const future = segments(track);
  ctx.setLineDash([]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#74c4ff';
  ctx.shadowBlur = 5;
  ctx.shadowColor = '#218bff';
  for (const line of future) { path(line); ctx.stroke(); }
  ctx.shadowBlur = 0;

  // Orient each arrow along the projected path, including when it crosses ±180°.
  for (const i of [15,45,75]) {
    const a = track[i-1], b = track[i+1];
    const dx = ((b.lon-a.lon+540)%360-180)*width/360;
    ctx.save();
    ctx.translate(x(track[i].lon),y(track[i].lat));
    ctx.rotate(Math.atan2(y(b.lat)-y(a.lat),dx));
    ctx.beginPath();
    ctx.moveTo(-4,-4); ctx.lineTo(2,0); ctx.lineTo(-4,4);
    ctx.strokeStyle = '#deefff';
    ctx.stroke();
    ctx.restore();
  }

  // Reserve space for the marker, observer and each short section of the route.
  // Split at the date line first to avoid reserving a box across the entire map.
  const selected = track[offset];
  const avoid = [];
  function reserve(cx,cy,w,h) { avoid.push([cx-w,cy-h,cx+w,cy+h]); }
  const labelSide = westLabel(selected) ? -1 : 1;
  reserve(x(selected.lon)+labelSide*32,y(selected.lat),54,18);
  reserve(width/2,height,146,34);
  const loc = window.SITE_LOC;
  if (loc) reserve(x(loc.lon),y(loc.lat),7,7);
  for (const line of [...past,...future]) {
    for (let i=1;i<line.length;i++) {
      const ax=x(line[i-1].lon), ay=y(line[i-1].lat);
      const bx=x(line[i].lon), by=y(line[i].lat);
      reserve((ax+bx)/2,(ay+by)/2,Math.abs(ax-bx)/2+3,Math.abs(ay-by)/2+3);
    }
  }

  function tag(px,py,label,accent) {
    ctx.font = '600 11px monospace';
    ctx.textAlign = 'center';
    const w = Math.ceil(ctx.measureText(label).width/2)+6;
    const cx = Math.max(w+3,Math.min(width-w-3,px));
    for (const cy of [py+23,py-23,py+32,py-32]) {
      if (cy<11 || cy>height-11) continue;
      if (avoid.some(([l,t,r,b])=>cx+w>=l && cx-w<=r && cy+9>=t && cy-9<=b)) continue;
      ctx.fillStyle = '#091625ed';
      ctx.beginPath();
      ctx.roundRect(cx-w,cy-9,2*w,18,4);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillText(label,cx,cy+4);
      reserve(cx,cy,w+2,11);
      break;
    }
  }

  for (const i of [90,0,30,60]) {
    if (offset===i) continue;
    const px=x(track[i].lon), py=y(track[i].lat);
    const boundary = i===90 || i===0;
    if (boundary) {
      ctx.fillStyle = '#0a1b2b';
      ctx.strokeStyle = i===90 ? '#ffcf84' : '#bce6ff';
      ctx.beginPath(); ctx.arc(px,py,5,0,Math.PI*2); ctx.fill(); ctx.stroke();
    }
    const color = i===90 ? '#ffcf84' : '#d7edff';
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(px,py,boundary?1.8:2.6,0,Math.PI*2); ctx.fill();
    if (boundary || width>490) tag(px,py,i===0?'Now':i===90?'End +90m':'+'+i+'m',color);
  }
  ctx.restore();
}

function drawSurface(time) {
  const scale = Math.min(devicePixelRatio || 1, 2);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  if (!width || !height) return;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#122b41';
  ctx.fillRect(0,0,width,height);
  if (land.naturalWidth) ctx.drawImage(land,0,0,width,height);
  if (on(byId('night'))) {
    path(nightBoundary(time, skyMath));
    ctx.fillStyle = 'rgba(2,8,21,.61)';
    ctx.fill();
    ctx.strokeStyle = '#98bded55';
    ctx.stroke();
  }

  const info = byId('oval-info');
  info.hidden = !on(layers);
  if (!info.hidden) {
    if (aurora && issueTime >= Date.now() - 5400000 && auroraTime > Date.now() - 900000) {
      ctx.drawImage(aurora,0,0,width,height);
      info.textContent = 'NOAA OVATION · ' + dateStamp(auroraTime) + ' · Green to pink indicates increasing activity. Forecast time stays fixed.';
    } else {
      info.textContent = ovalBusy ? 'Loading NOAA forecast…' : 'Current NOAA aurora forecast unavailable.';
    }
  }

  ctx.font = '10px monospace';
  ctx.fillStyle = '#9db4ca';
  for (let lon=-150; lon<=150; lon+=30) {
    ctx.strokeStyle = '#c4ddff20';
    path([{lon,lat:90},{lon,lat:-90}]);
    ctx.stroke();
    if (width>500 && lon%60===0) ctx.fillText(Math.abs(lon)+'°'+(lon<0?'W':lon?'E':''), x(lon)+4, 15);
  }
  for (const lat of [-60,-30,0,30,60]) {
    ctx.strokeStyle = lat===0 ? '#aac5de55' : '#c4ddff20';
    path([{lon:-180,lat},{lon:180,lat}]);
    ctx.stroke();
    if (width>500) ctx.fillText(Math.abs(lat)+'°'+(lat<0?'S':lat?'N':''), 6, y(lat)-4);
  }
  if (track) drawTrack(Number(slider.value));
  const loc = window.SITE_LOC;
  byId('observer').textContent = loc ? '◆ ' + (loc.name || 'Your location') : '';
  if (loc) {
    ctx.translate(x(loc.lon),y(loc.lat)); ctx.rotate(Math.PI/4);
    ctx.fillStyle='#48f2cb'; ctx.strokeStyle='#07131f'; ctx.lineWidth=1.5;
    ctx.fillRect(-4,-4,8,8); ctx.strokeRect(-4,-4,8,8);
  }
}

// Leave room for the time on the ISS badge, even on a narrow map.
function westLabel(point) {
  return x(point.lon) > width - 88;
}

function showMarker(point) {
  marker.hidden = !point;
  if (!point) return;
  marker.style.transform = 'translate('+x(point.lon)+'px,'+y(point.lat)+'px) translate(-50%,-50%)';
  marker.classList.toggle('west-label', westLabel(point));
}

function render() {
  const offset = Number(slider.value);
  const current = isCurrent(latest,base) && !failed;
  const point = track?.[offset] || latest;
  drawSurface(track?.[offset]?.time ?? base);
  marker.querySelector('b').textContent = !track ? 'ISS' : offset ? 'ISS +'+offset+'m' : 'ISS now';
  showMarker(point);
  byId('position-type').textContent = track ? (offset ? '+'+offset+' min · Predicted' : 'Estimated now')
    : current ? 'Reported' : latest ? 'Last known' : busy ? 'Locating ISS…' : 'Position unavailable';
  const dated = point && (Math.floor(point.time/86400000)!==Math.floor(base/86400000) || (!track && !current));
  byId('position-text').textContent = point ? [dated?dateStamp(point.time):stamp(point.time),coords(point),km(point)].join(' · ') : '';
  byId('track-state').textContent = track ?
    'SGP4 · CelesTrak ' + (snapshot.stale ? 'last available ' : '') + 'epoch ' + dateStamp(Date.parse(station.epoch))
    : checking ? 'Checking orbital data…' : 'Track unavailable · No recent orbital elements';
  panel.querySelector('.timeline-controls').hidden = !track;
  byId('now').disabled = paused() || !offset;
  slider.disabled = paused();
  slider.setAttribute('aria-valuetext', offset ? offset+' minutes ahead' : 'Now');
  const status = latest ? (current ? 'Report' : 'Last known') + ' · ' + latest.source + ' · ' +
    (current ? stamp(latest.time) : dateStamp(latest.time)) : busy ? 'Checking position…' : 'Position feed unavailable';
  if (byId('iss-updated')) {
    // Side telemetry always describes now, even when the map is scrubbed forward.
    // Published velocity is km/h, while SGP4 returns km/s.
    const estimate=track?.[0];
    const reading=current||!estimate?latest:estimate;
    const estimatedSpeed=estimate&&!Number.isFinite(current?latest?.speed:undefined);
    const speed=estimatedSpeed?estimate.speed*3600:reading?.speed;
    byId('iss-updated').textContent = !current&&estimate
      ? 'SGP4 estimate · '+stamp(estimate.time)+' · Report unavailable'
      : status+(estimatedSpeed?' · Speed estimated':'');
    byId('iss-lat').textContent = reading ? coord(reading.lat,'NS') : '—';
    byId('iss-lon').textContent = reading ? coord(reading.lon,'EW') : '—';
    byId('iss-alt').textContent = km(reading);
    byId('iss-speed').textContent = Number.isFinite(speed) ? Math.round(speed).toLocaleString()+' km/h' : '—';
  } else if (latest) {
    byId('track-state').textContent += ' · ' + status + (track ? ' · ' + coords(latest) : '');
  }
}

function rebuild() {
  if (paused() || document.hidden) {
    cancelAnimationFrame(frame);
    return;
  }
  base = Date.now();
  const points = forecast(station,base,window.satellite,base,lookback);
  // Both paths share the same sample at t=0. Slider indices stay in minutes from now.
  trail = points?.slice(0,lookback+1);
  track = points?.slice(lookback);
  if(window.dashboardFeeds){
    const current=isCurrent(latest,base)&&!failed;
    if(!checking)window.dashboardFeeds.set('orbit',{time:Date.parse(station?.epoch),stale:snapshot?.stale||!track});
    if(!current&&track){
      window.dashboardFeeds.set('position',{time:track[0].time,source:'SGP4 model',estimate:true,point:track[0]});
    }else if(latest||failed){
      window.dashboardFeeds.set('position',{time:latest?.time,source:latest?.source,stale:!current,point:latest});
    }
  }
  panel.querySelector('.track-key').hidden = !track;
  if (!track) slider.value = 0;
  lastSecond=undefined;
  render();
  animate();
}

// Short interpolation between adjacent SGP4 samples. Never extrapolate during a suspended tab.
let frame, lastSecond;
function animate() {
  cancelAnimationFrame(frame);
  if (panel.classList.contains("show-globe") || !track || paused() || reduced.matches || document.hidden || +slider.value) return;
  const now = Date.now();
  const fraction = (now-base)/60000;
  if (fraction < 0 || fraction >= 1) return;
  const [a,b] = track;
  const delta = ((b.lon-a.lon+540)%360)-180;
  const point = {lat:a.lat+(b.lat-a.lat)*fraction, lon:(a.lon+delta*fraction+540)%360-180,
    altitude:a.altitude+(b.altitude-a.altitude)*fraction};
  showMarker(point);
  const second = Math.floor(now/1000);
  if (lastSecond!==second) {
    lastSecond = second;
    byId('position-text').textContent = [stamp(now),coords(point),km(point)].join(' · ');
  }
  frame = requestAnimationFrame(animate);
}

async function fetchPosition() {
  if (busy || document.hidden || paused()) return;
  busy = true;
  let candidate;
  for (const url of ['https://api.wheretheiss.at/v1/satellites/25544','/n2yo?type=positions&id=25544&seconds=1']) {
    try {
      const response = await fetch(url,{signal:AbortSignal.timeout(7500)});
      if (!response.ok) continue;
      const next = report(await response.json(), Date.now());
      if (next && (!candidate || next.time > candidate.time)) candidate = next;
      if (isCurrent(candidate,Date.now())) break;
    } catch {}
  }
  busy = false;
  failed = !candidate || !!(latest && candidate.time < latest.time);
  if (!failed && !paused()) {
    latest = candidate;
    if (isCurrent(latest,Date.now())) window.missionEvent?.('Orbit',latest.time,'ISS report · '+coords(latest)+' · '+km(latest));
  }
  rebuild();
}

let ovalBusy = false, ovalPixels;
function syncOval() {
  const enabled=on(layers);
  const current=enabled && aurora && issueTime>=Date.now()-5400000 && auroraTime>Date.now()-900000;
  const text=current?'NOAA OVATION · '+dateStamp(auroraTime)+' · Green to pink indicates increasing activity':
    ovalBusy?'Loading NOAA forecast…':'Current aurora forecast unavailable';
  panel.dispatchEvent(new CustomEvent('ovalchange',{detail:{enabled,text,pixels:current?ovalPixels:null}}));
}
async function fetchOval() {
  if (!on(layers) || ovalBusy || document.hidden || paused()) return;
  ovalBusy = true;
  syncOval();
  render();
  try {
    const response = await fetch('https://services.swpc.noaa.gov/json/ovation_aurora_latest.json',{signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error();
    const data = await response.json();
    const issue = Date.parse(data['Observation Time']), time = Date.parse(data['Forecast Time']);
    if (!(issue <= Date.now()+60000 && time >= issue && time <= issue+7200000)) throw new Error();
    const grid = document.createElement('canvas');
    grid.width=360; grid.height=181;
    const brush = grid.getContext('2d');
    let valid = 0;
    for (const [lon,lat,value] of data.coordinates) {
      if (!(Number.isFinite(value) && value >= 0 && value <= 100 && lon>=0 && lon<360 && Math.abs(lat)<=90)) continue;
      valid++;
      if (value<6) continue;
      brush.globalAlpha = Math.min(.94, value/32);
      brush.fillStyle = value<25?'#23fa9c':value<50?'#c5fc54':value<75?'#ffae47':'#ff5684';
      brush.fillRect((lon+180)%360,90-lat,1,1);
    }
    if (valid<60000) throw new Error();
    ovalPixels=brush.getImageData(0,0,360,181).data;
    aurora = grid; auroraTime = time; issueTime = issue;
  } catch {
    aurora = null;
  } finally {
    ovalBusy = false;
    if(!paused())syncOval();
    if (!paused()) render();
  }
}

for (const button of panel.querySelectorAll('.orbit-head .layers button')) button.onclick = () => {
  button.setAttribute('aria-pressed',String(!on(button)));
  if (button === layers) {
    if (on(layers)) fetchOval();
    else syncOval();
  }
  render();
};
slider.oninput = () => { render(); animate(); };
byId('now').onclick = () => { slider.value=0; slider.oninput(); slider.focus(); };
land.onload = render;
land.src = '/assets/land.svg';
new ResizeObserver(render).observe(canvas);
reduced.addEventListener('change',rebuild);
const locationHandler = window.onLocationReady;
window.onLocationReady = loc => { locationHandler?.(loc); render(); };
spaceData.watch('stations',180,payload => {
  checking = false;
  snapshot = payload;
  globe.update(payload);
  station = payload?.data.find(row => Number(row.id) === 25544);
  rebuild();
});
function resume() {
  panel.querySelector('[name=aurora]').disabled=paused();
  slider.disabled = paused();
  byId('now').disabled = paused() || !Number(slider.value);
  for (const button of panel.querySelectorAll('.orbit-head .layers button')) button.disabled = paused();
  rebuild(); fetchPosition(); fetchOval();
}
document.addEventListener('visibilitychange',resume);
document.addEventListener('consolechange',resume);
panel.addEventListener('modechange',rebuild);
const params=new URLSearchParams(location.search);
if(params.get('layers')==='aurora'){
  byId('sphere').click();
  panel.querySelector('[name=aurora]').click();
  const pole=params.get('pole')==='south'?'-68':'68';
  panel.querySelector('[data-pole="'+pole+'"]').click();
}
fetchPosition();
setInterval(fetchPosition,30000);
setInterval(fetchOval,300000);
