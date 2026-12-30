// A calendar date is not an exact peak instant. Sample the preceding and following
// nights, picking the longest dark interval with the radiant at least 20° high.
export function viewingWindow(shower, location, now, sky) {
  const deg = Math.PI/180;
  const midnight = Date.parse(shower.date);
  const step = 10*60000;
  const start = Math.max(midnight-12*3600000,Math.ceil(now/step)*step);
  const end = midnight+36*3600000;
  let best, first;
  for (let time=start; time<=end; time+=step) {
    const jd=sky.jde(new Date(time)), lst=sky.siderealTime(jd,location.lon);
    const sun=sky.sunPos(jd);
    const dark=sky.altAz(sun.ra,sun.dec,lst,location.lat*deg).alt <= -12*deg;
    const high=sky.altAz(shower.ra*deg,shower.dec*deg,lst,location.lat*deg).alt >= 20*deg;
    if (dark && high) {
      first ??= time;
      if (time>first && (!best || time-first>best.end-best.start)) best={start:first,end:time};
    } else first=undefined;
  }
  return best;
}
