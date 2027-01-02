export function youtube(value){
  try{
    const u=new URL(value);
    if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
    let code;
    if(u.hostname==='youtu.be')code=u.pathname.slice(1);
    else if(['www.youtube.com','youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(u.hostname)){
      code=u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:live|embed)\/([^/]+)\/?$/)?.[1];
    }
    return /^[\w-]{11}$/.test(code)?code:null;
  }catch{return null;}
}
// Keep the launch-day cadence for test webcasts, holds and the first day after flight.
export function refreshMinutes(info,now){
  const launch=info?.launch;
  if(!launch||launch.stale||info.recent||launch.row.status?.id===5)return 5;
  const near=time=>Number.isFinite(time)&&Math.abs(time-now)<=86400000+15*60000;
  return near(info.clock?.time)||near(Date.parse(launch.row.net))?5:15;
}
export function remaining(ms){
  const s=Math.max(0,Math.ceil(ms/1000));
  return (s>=86400?Math.floor(s/86400)+'d ':'')+
    [Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':');
}
const artemis=row=>/\bArtemis\s+(III|3)\b/i.test(row?.name);
const precise=p=>p==='Minute'||p==='Second';
// The upstream upcoming listing loses its webcast just as viewers arrive.
// Carry links for a day. Never use an old listing to start a new clock.
export function retainWebcasts(previous,next){
  return [...(previous?.data||[]),...(previous?.recent||[])].filter(row=>{
    const age=next.updatedAt-Date.parse(row.date);
    return artemis(row)&&youtube(row.webcast)&&age>=0&&age<86400000&&!next.data.some(x=>x.name===row.name);
  });
}
function matchesRecent(feed,now){
  if(!feed||feed.stale||!Number.isFinite(feed.updatedAt)||now-feed.updatedAt>7200000)return;
  const row=feed.recent?.find(e=>artemis(e)&&precise(e.precision)&&Date.parse(e.date)<=now&&now-Date.parse(e.date)<86400000);
  if(row)return {row,updated:feed.updatedAt};
}
export function schedule(feeds,now){
  const matches=name=>{
    const feed=feeds[name];
    if(!Array.isArray(feed?.data))return [];
    return feed.data.filter(artemis).map(row=>({
      row,updated:feed.updatedAt,stale:!!feed.stale||!Number.isFinite(feed.updatedAt)||now-feed.updatedAt>7200000
    }));
  };
  const launches=['artemis','launches','launchHistory'].flatMap(matches)
    .filter(x=>Number.isFinite(Date.parse(x.row.net)))
    .sort((a,b)=>Number(a.stale)-Number(b.stale)||b.updated-a.updated);
  const launch=launches[0];
  const events=matches('events').filter(x=>precise(x.row.precision)&&Date.parse(x.row.date)>now-86400000)
    .sort((a,b)=>Date.parse(a.row.date)-Date.parse(b.row.date));
  const row=launch?.row;
  const net=Date.parse(row?.net);
  const exact=precise(row?.net_precision?.name);
  const go=exact&&!launch.stale&&row.status?.id===1;
  const next=events.find(x=>!x.stale&&Date.parse(x.row.date)>now);
  // Do not jump to a later briefing while the ground test or the launch is underway.
  const saved=matchesRecent(feeds.events,now);
  const recent=events.findLast(x=>!x.stale&&Date.parse(x.row.date)<=now)||saved;
  const nearLaunch=exact&&Math.abs(net-now)<86400000;
  let clock=null;
  if(go&&net>now&&(nearLaunch||!next||net<=Date.parse(next.row.date)))clock={label:'Until launch target',time:net,launch:true};
  else if(!nearLaunch&&!recent&&next)clock={label:eventTitle(next.row)+' coverage',time:Date.parse(next.row.date)};
  const streams=[];
  function add(url,label){
    const code=youtube(url);
    if(code&&!streams.some(x=>x.code===code))streams.push({code,label});
  }
  const launchVideos=()=>{
    for(const listing of launches){
      if(listing.row.net!==row.net||now-net>86400000)continue;
      for(const v of listing.row.vid_urls||[])add(v.url,'Artemis III launch'+(listing.stale?' · saved':''));
    }
  };
  if(nearLaunch)launchVideos();
  for(const saved of feeds.events?.recent||[]){
    const age=now-Date.parse(saved.date);
    if(artemis(saved)&&age>=0&&age<86400000)add(saved.webcast,eventTitle(saved)+' · saved');
  }
  for(const e of events)add(e.row.webcast,eventTitle(e.row)+(e.stale?' · saved':''));
  if(!nearLaunch)launchVideos();
  return {launch,clock,recent:!nearLaunch&&recent,streams,go};
}
export function eventTitle(row){
  return row.name.replace(/^Artemis\s+(III|3)\s+/i,'').replace(/Wet Dress Rehearsal/i,'Tanking test');
}
