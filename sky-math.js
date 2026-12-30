(() => {
const DEG = Math.PI / 180;
function jde(d){return d.getTime()/86400000+2440587.5;}
function siderealTime(jd, longitude){
  const T=(jd-2451545.0)/36525;
  let g=100.4606184+36000.7700536*T+0.000387933*T*T;
  g=((g%360)+360)%360;
  const ut=(((jd+0.5)%1+1)%1)*360;
  return((g+ut+longitude)%360)*DEG;
}
function sunPos(jd){
  const n=jd-2451545.0,L=(280.460+0.9856474*n)%360,g=((357.528+0.9856003*n)%360)*DEG;
  const lam=(L+1.915*Math.sin(g)+0.020*Math.sin(2*g))*DEG,eps=23.439*DEG;
  return{ra:Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam)),dec:Math.asin(Math.sin(eps)*Math.sin(lam))};
}
function moonPos(jd){
  const D=jd-2451545.0,M=(134.963+13.064993*D)*DEG,L=(218.316+13.176396*D)*DEG,F=(93.272+13.229350*D)*DEG;
  const lon=(218.316+13.176396*D+6.289*Math.sin(M)-1.274*Math.sin(2*L-M)+0.658*Math.sin(2*L))*DEG;
  const lat=(5.128*Math.sin(F))*DEG,eps=23.439*DEG;
  return{ra:Math.atan2(Math.sin(lon)*Math.cos(eps)-Math.tan(lat)*Math.sin(eps),Math.cos(lon)),
    dec:Math.asin(Math.sin(lat)*Math.cos(eps)+Math.cos(lat)*Math.sin(eps)*Math.sin(lon))};
}
// JPL approximate planetary positions, Table 1, 1800–2050.
// https://ssd.jpl.nasa.gov/planets/approx_pos.html
const elements = {
  Mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  Venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  Earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  Mars: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  Jupiter: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  Saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  Uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  Neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
};

function heliocentric(jd, planet, meanAnomalyRadians) {
  const pair=elements[planet];
  if (!pair) return null;
  const [base,rates]=pair;
  const centuries=(jd-2451545)/36525;
  const [a,e,inclination,longitude,perihelion,node]=base.map((value,index)=>value+rates[index]*centuries);
  const mean=meanAnomalyRadians ?? ((longitude-perihelion)%360)*DEG;
  let eccentric=mean;
  for (let i=0;i<8;i++) eccentric-=(eccentric-e*Math.sin(eccentric)-mean)/(1-e*Math.cos(eccentric));
  const x=a*(Math.cos(eccentric)-e);
  const y=a*Math.sqrt(1-e*e)*Math.sin(eccentric);
  const argument=(perihelion-node)*DEG, tilt=inclination*DEG, ascending=node*DEG;
  return { ...orbitalVector(x,y,argument,tilt,ascending), a };
}

function orbitalVector(x,y,argument,tilt,ascending) {
  const u=x*Math.cos(argument)-y*Math.sin(argument);
  const v=x*Math.sin(argument)+y*Math.cos(argument);
  return {
    x: u*Math.cos(ascending)-v*Math.cos(tilt)*Math.sin(ascending),
    y: u*Math.sin(ascending)+v*Math.cos(tilt)*Math.cos(ascending),
    z: v*Math.sin(tilt),
  };
}

function fromEarth(jd, body) {
  const earth=heliocentric(jd, 'Earth');
  const x=body.x-earth.x, y=body.y-earth.y, z=body.z-earth.z;
  const obliquity=23.43928*DEG;
  const north=y*Math.sin(obliquity)+z*Math.cos(obliquity);
  const east=y*Math.cos(obliquity)-z*Math.sin(obliquity);
  return { ra: Math.atan2(east,x), dec: Math.atan2(north,Math.hypot(x,east)) };
}

function planetRaDec(jd, planet) {
  const body=heliocentric(jd, planet);
  return body ? fromEarth(jd, body) : null;
}

function cometRaDec(jd, orbit) {
  if (!orbit?.every(Number.isFinite)) return null;
  const [e,q,inclination,node,perihelion,tp]=orbit;
  if (q<=0 || e<0 || Math.abs(1-e)<0.0001) return null;
  const a=q/Math.abs(1-e);
  const mean=0.01720209895*(jd-tp)/a**1.5;
  const hyperbolic=e>1;
  const anomaly=hyperbolic ? mean : (mean+Math.PI)%(2*Math.PI)-Math.PI;
  const target=Math.abs(anomaly);
  let low=0, high=hyperbolic ? 1+Math.asinh(target/e)+1 : 2*Math.PI;
  for (let i=0;i<40;i++) {
    const middle=(low+high)/2;
    const calculated=hyperbolic ? e*Math.sinh(middle)-middle : middle-e*Math.sin(middle);
    if (calculated<target) low=middle;
    else high=middle;
  }
  const solution=Math.sign(anomaly)*(low+high)/2;
  const x=hyperbolic ? a*(e-Math.cosh(solution)) : a*(Math.cos(solution)-e);
  const y=hyperbolic ? a*Math.sqrt(e*e-1)*Math.sinh(solution) : a*Math.sqrt(1-e*e)*Math.sin(solution);
  return fromEarth(jd, orbitalVector(x,y,perihelion*DEG,inclination*DEG,node*DEG));
}
function altAz(ra,dec,lst,lat){
  const ha=lst-ra,sinA=Math.sin(dec)*Math.sin(lat)+Math.cos(dec)*Math.cos(lat)*Math.cos(ha);
  const alt=Math.asin(Math.max(-1,Math.min(1,sinA)));
  const cosZ=(Math.sin(dec)-Math.sin(alt)*Math.sin(lat))/(Math.cos(alt)*Math.cos(lat)||0.001);
  const az0=Math.acos(Math.max(-1,Math.min(1,cosZ)));
  return{alt,az:Math.sin(ha)>0?(2*Math.PI-az0):az0};
}

function crossings(body, start, latitude, longitude, altitude = 0) {
  function position(time) {
    const jd = jde(new Date(time));
    const coords = body(jd);
    return altAz(coords.ra, coords.dec, siderealTime(jd, longitude), latitude * DEG);
  }

  const step = 10 * 60000;
  const threshold = altitude * DEG;
  let previous = position(start).alt - threshold;
  let rise, set;
  for (let time = start + step; time <= start + 86400000; time += step) {
    const current = position(time).alt - threshold;
    if ((!rise && previous < 0 && current >= 0) || (!set && previous >= 0 && current < 0)) {
      const timestamp = time - step + step * (-previous) / (current - previous);
      const crossing = { timestamp, azimuth: position(timestamp).az / DEG };
      if (current >= 0) rise = crossing;
      else set = crossing;
      if (rise && set) break;
    }
    previous = current;
  }
  return { rise, set };
}

function nextPlanetPair(now, latitude, longitude) {
  const planets = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
  let closest;
  for (let time = now; time <= now + 86400000; time += 30 * 60000) {
    const jd = jde(new Date(time));
    const lst = siderealTime(jd, longitude);
    const sun = sunPos(jd);
    if (altAz(sun.ra, sun.dec, lst, latitude * DEG).alt >= -6 * DEG) continue;
    const visible = planets.flatMap(name => {
      const {ra, dec} = planetRaDec(jd, name);
      const look = altAz(ra, dec, lst, latitude * DEG);
      return look.alt >= 10 * DEG ? [{ name, ra, dec, ...look }] : [];
    });
    for (let i = 0; i < visible.length; i++) {
      const a = visible[i];
      for (const b of visible.slice(i + 1)) {
        const dot = Math.sin(a.dec) * Math.sin(b.dec) +
          Math.cos(a.dec) * Math.cos(b.dec) * Math.cos(a.ra - b.ra);
        const separation = Math.acos(Math.max(-1, Math.min(1, dot))) / DEG;
        if (separation <= 5 && (!closest || separation < closest.separation)) {
          closest = { a: a.name, b: b.name, alt: a.alt / DEG, az: a.az / DEG, separation, time };
        }
      }
    }
  }
  return closest;
}

window.skyMath = { jde, siderealTime, sunPos, moonPos, planetRaDec, altAz, crossings, heliocentric, cometRaDec, nextPlanetPair };
})();
