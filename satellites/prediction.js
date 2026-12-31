// SGP4 in TEME, observer coordinates in degrees, timestamps in UTC milliseconds.
const rad=Math.PI/180;
const hour=3600000;
export const bearing=az=>['N','NE','E','SE','S','SW','W','NW'][Math.round(az/45)%8];

export function freshOrbit(epoch,now){
  const age=now-Date.parse(epoch);
  return age>=-hour && age<=72*hour;
}

// A cylindrical Earth shadow is sufficient for the planning display.
// Penumbra, refraction, surface reflectivity and local obstructions are omitted.
export function sunlit({x,y,z},{ra,dec}){
  const along=(x*Math.cos(ra)+y*Math.sin(ra))*Math.cos(dec)+z*Math.sin(dec);
  return along>=0 || x*x+y*y+z*z-along*along>6378.137**2;
}
export function sampleOrbit(elements,site,lib,math){
  const orbit=lib.json2satrec(elements);
  const observer={latitude:site.lat*rad,longitude:site.lon*rad,height:0};
  return (time,detail=false)=>{
    const date=new Date(time);
    const position=lib.propagate(orbit,date)?.position;
    if(!position)throw Error('Cannot propagate orbit');
    const sidereal=lib.gstime(date);
    const look=lib.ecfToLookAngles(observer,lib.eciToEcf(position,sidereal));
    const el=look.elevation/rad;
    if(!Number.isFinite(el))throw Error('Invalid elevation');
    if(!detail)return {time,el};
    const sun=math.sunPos(math.jde(date));
    const altitude=math.altAz(sun.ra,sun.dec,sidereal+observer.longitude,observer.latitude).alt/rad;
    const light=sunlit(position,sun);
    return {time,el,az:look.azimuth/rad,km:look.rangeSat,altitude,light,candidate:light&&altitude<=-6};
  };
}

// A 20-minute margin on each side captures ongoing and final low-orbit passes.
// Search at 20 s cadence and resolve the near-horizon segments to one second.
export function passes(sample,now,hours){
  const end=now+hours*hour,buffer=20*60000,step=20000;
  const rows=[];
  let current,previous;
  for(let t=Math.floor(now/1000)*1000-buffer;t<=end+buffer;t+=step){
    const el=sample(t).el;
    if(previous!==undefined&&(previous>=7||el>=7||current)){
      for(let s=t-step+1000;s<=t;s+=1000){
        if(sample(s).el>=10){
          const point=sample(s,true);
          current??={start:s,peak:point,points:[],windows:[]};
          current.points.push(point);
          current.end=s;
          if(point.el>current.peak.el)current.peak=point;
          if(point.candidate){
            const last=current.windows.at(-1);
            if(last&&last.end===s-1000)last.end=s;
            else current.windows.push({start:s,end:s});
          }
        }else if(current){
          current.windows=current.windows.filter(w=>w.end-w.start>=10000);
          if(current.end>now&&current.start<end&&current.points.length>1)rows.push(current);
          current=null;
        }
      }
    }
    previous=el;
  }
  return rows;
}
export function included(rows,now,peak,onlyCandidates){
  return rows.filter(r=>r.end>now&&r.peak.el>=peak&&(!onlyCandidates||r.windows.some(w=>w.end>now)));
}
