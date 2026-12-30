// Geometric altitudes only. Times and window boundaries use UTC milliseconds.
export function skySample(time,location,math) {
  const jd=math.jde(new Date(time));
  const lst=math.siderealTime(jd,location.lon);
  const alt=body=>math.altAz(body.ra,body.dec,lst,location.lat*Math.PI/180).alt*180/Math.PI;
  const sun=alt(math.sunPos(jd)),moon=alt(math.moonPos(jd));
  const state=sun>=0?'day':sun>=-12?'twilight':moon>=0?'moonlit':'dark';
  return {time,sun,moon,state};
}
export function nightPlan(start,location,math) {
  const step=600000;
  const samples=Array.from({length:144},(_,i)=>skySample(start+i*step,location,math));
  function longest(test){
    let best=null,window=null;
    for(const s of samples) {
      if(!test(s)){window=null;continue;}
      window??={start:s.time};
      window.end=s.time+step;
      if(!best || window.end-window.start>best.end-best.start)best=window;
    }
    return best;
  }
  return {samples,moonless:longest(s=>s.state==='dark'),night:longest(s=>s.sun< -12)};
}
export function satelliteLook(model,date,location,lib) {
  if(!model)return null;
  try {
    const p=lib.propagate(model,date)?.position;
    if(!p)return null;
    const look=lib.ecfToLookAngles({latitude:location.lat*Math.PI/180,longitude:location.lon*Math.PI/180,
      height:(location.alt||0)/1000},lib.eciToEcf(p,lib.gstime(date)));
    return look.elevation>0?look:null;
  }catch{return null;}
}
