const minute=60000,hour=60*minute;
export const sources={
  position:['ISS position','Position report',90000,'/satellites/'],
  orbit:['ISS orbit','CelesTrak epoch',72*hour,'/satellites/#planner'],
  dsn:['Antenna contacts','NASA DSN',3*minute,'/deep-space/'],
  kp:['Geomagnetic index','NOAA · Kp',15*minute,'/space-weather/'],
  wind:['Solar wind','NOAA · plasma',15*minute,'/space-weather/'],
  launches:['Launch schedule','Launch Library',2*hour,'/launches/'],
  events:['Station events','Launch Library',2*hour,'/observing-calendar/'],
  crew:['Crew roster','Launch Library',2*hour,'/space-stations/'],
  approaches:['Close approaches','NASA JPL',12*hour,'/near-earth-objects/']
};
export function age(ms){
  const secs=Math.max(0,Math.floor(ms/1000));
  if(secs<60)return secs+' s';
  const minutes=Math.floor(secs/60);
  if(minutes<60)return minutes+' min';
  const hours=Math.floor(minutes/60);
  if(hours<24)return hours+' h'+(minutes%60?' '+minutes%60+' min':'');
  return Math.floor(hours/24)+' d'+(hours%24?' '+hours%24+' h':'');
}
export function describe(id,record,now){
  const [title,provider,limit,href]=sources[id];
  const time=record?.time;
  const valid=Number.isFinite(time)&&time>0&&time<=now+minute;
  let kind;
  if(!record)kind='Checking';
  else if(record.estimate&&valid&&now-time<=limit)kind='Estimate';
  else if(!valid)kind='Unavailable';
  else if(record.stale||now-time>limit)kind='Last known';
  else kind='Current';
  return {title,source:record?.source||provider,href,kind,when:valid?time:null,
    age:valid?age(now-time):'—',limit:limit<120000?Math.round(limit/1000)+' s':age(limit)};
}
