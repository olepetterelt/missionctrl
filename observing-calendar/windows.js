const minute=60000, step=10*minute;
const rad=Math.PI/180;
export const day=86400000;
export function elevation(name,ms,location,math) {
  const jd=math.jde(new Date(ms));
  const pos=name==='Moon'?math.moonPos(jd):name==='Sun'?math.sunPos(jd):math.planetRaDec(jd,name);
  const {alt,az}=math.altAz(pos.ra,pos.dec,math.siderealTime(jd,location.lon),location.lat*rad);
  return {alt:alt/rad,az:az/rad};
}
export function windowFor(start,location,target,math) {
  const states=[];
  let best=null,active=null;
  for(let i=0;i<144;i++){
    const time=start+i*step;
    const sun=elevation('Sun',time,location,math).alt;
    const moon=elevation('Moon',time,location,math).alt;
    const alt=target==='Dark sky'?null:elevation(target,time,location,math).alt;
    const ok=target==='Dark sky'?sun< -18&&moon<0:sun< -6&&alt>=15;
    states.push(ok?'open':sun>=0?'day':sun>=-18?'dusk':moon>=0?'moon':'night');
    if(!ok){active=null;continue;}
    if(!active)active={start:time,end:time,peak:time,alt};
    active.end=time+step;
    if(alt>active.alt){active.alt=alt;active.peak=time;}
    if(!best||active.end-active.start>best.end-best.start)best=active;
  }
  return {best,states};
}
export function validateArchive(data) {
  if(!Array.isArray(data)||data.length>5000)throw Error('Invalid file');
  return data.map(row=>{
    if(!row||typeof row.id!=='string'||!/^[a-z0-9-]{1,60}$/i.test(row.id)||
      typeof row.target!=='string'||!row.target.trim()||row.target.length>100||
      typeof row.notes!=='string'||row.notes.length>2500||
      !['Planned','Observed','Missed'].includes(row.status)||
      !Number.isSafeInteger(row.time)||row.time<0||row.time>=Date.UTC(2100,0))throw Error('Invalid entry');
    const {id,target,notes,status,time}=row;
    return {id,target,notes,status,time};
  });
}
