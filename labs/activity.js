import {describe} from './feed-state.js';
import {bitrate} from '../deep-space/metrics.js';
import {contactNames} from '../deep-space/targets.js';
import {schedule,eventTitle,remaining} from '../artemis-live/schedule.js';
import {flybys} from './watch.js';
import {ld} from '../near-earth-objects/distances.js';

const hour=3600000,day=24*hour;
const current=(feeds,key,now)=>describe(key,feeds.get(key),now).kind==='Current'?feeds.get(key):null;
const list=value=>Array.isArray(value)?value:[];
const date=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
const eta=ms=>ms>=2*day?'in '+Math.round(ms/day)+' days':ms>=2*hour?'in '+Math.round(ms/hour)+' h':'in '+Math.ceil(ms/60000)+' min';
const room='/artemis-live/';
const exact=row=>['Minute','Second'].includes(row.net_precision?.name);
const isIII=row=>/\bArtemis\s+(III|3)\b/i.test(row?.name);
const names={...contactNames,VGR1:'Voyager 1',VGR2:'Voyager 2',M20:'Perseverance',MSL:'Curiosity',
  JWST:'Webb',JNO:'Juno',NHPC:'New Horizons',LRO:'LRO',EURC:'Europa Clipper',SPP:'Parker Solar Probe'};

// Each bar is one reported downlink, in antenna order. No generated samples.
export function downlinks(feeds,now){
  return list(current(feeds,'dsn',now)?.links).filter(l=>l?.rx&&l.name&&l.site&&Number.isFinite(l.rate)&&l.rate>0);
}
export function barHeight(rate){
  return Math.min(100,Math.round(10+10*Math.log10(1+rate)));
}

function artemis(launches,events,now){
  const snapshot=record=>record&&{data:record.data,updatedAt:record.time};
  const history=launches?.recent;
  const {clock,launch,recent}=schedule({
    launches:snapshot(launches),events:snapshot(events),
    launchHistory:history?.updatedAt<=now&&now-history.updatedAt<2*hour?history:null
  },now);
  const row=launch?.row;
  const delta=Date.parse(row?.net)-now;
  if(row&&exact(row)&&Math.abs(delta)<day){
    const status=row.status?.abbrev;
    const text=clock?.launch?'Launch target in '+remaining(delta):
      status==='Hold'?'Launch on hold':status==='Go'?'Target passed · Check NASA':
      'Launch · '+(row.status?.name||status||'Awaiting confirmation');
    return {text,priority:3};
  }
  const saved=list(events?.recent).find(e=>isIII(e)&&Date.parse(e.date)<=now&&now-Date.parse(e.date)<day);
  const last=recent?.row||saved;
  if(last)return {text:eventTitle(last)+' · Check coverage',priority:1};
  if(clock&&!clock.launch&&clock.time-now<8*day){
    const label=clock.label.replace(/ coverage$/,'').replace('Tanking test Press Conference','Tanking briefing');
    return {text:label+' '+eta(clock.time-now),priority:clock.time-now<hour?2:0};
  }
  return null;
}

export function activities(feeds,now){
  const items=[];
  const add=(id,tag,text,href,priority=0)=>items.push({id,tag,text,href,priority});
  const links=downlinks(feeds,now);
  const link=links.reduce((best,l)=>!best||l.rate>best.rate?l:best,null);
  if(link){
    const craft=Object.hasOwn(names,link.name)?names[link.name]:link.name;
    const params=new URLSearchParams({site:link.site});
    if(link.key)params.set('contact',link.key);
    add('dsn','DSN',craft+' → '+link.site+' · '+bitrate(link.rate),'/deep-space/?'+params);
  }
  const position=feeds.get('position');
  const kind=describe('position',position,now).kind;
  const p=position?.point;
  if(p&&['Current','Estimate'].includes(kind)&&Number.isFinite(p.altitude)&&p.altitude>0&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180){
    const coords=Math.abs(p.lat).toFixed(1)+(p.lat<0?'°S':'°N')+' '+Math.abs(p.lon).toFixed(1)+(p.lon<0?'°W':'°E');
    add('iss',kind==='Estimate'?'ISS est.':'ISS',Math.round(p.altitude)+' km · '+coords,'/satellites/');
  }
  const kp=current(feeds,'kp',now)?.value;
  if(Number.isFinite(kp)&&kp>=0&&kp<=9){
    const label=kp>=7?'Strong geomagnetic storm':kp>=5?'Geomagnetic storm':kp>=4?'Active geomagnetic field':kp>=3?'Unsettled geomagnetic field':'Quiet geomagnetic field';
    add('kp','NOAA',label+' · Kp '+kp.toFixed(1),'/space-weather/',kp>=5?2:0);
  }
  const launches=current(feeds,'launches',now);
  const mission=artemis(launches,current(feeds,'events',now),now);
  if(mission)add('artemis','Artemis III',mission.text,room,mission.priority);
  const photo=feeds.get('mars');
  if(photo?.name&&photo.time<=now&&now-photo.time<2*day){
    add('mars','Mars',photo.name+' imagery · '+date.format(photo.time)+' UTC','/mars-rovers/');
  }
  const next=list(launches?.data).filter(r=>r?.name&&!isIII(r)&&exact(r)&&r.status?.id===1&&Date.parse(r.net)>now)
    .sort((a,b)=>Date.parse(a.net)-Date.parse(b.net))[0];
  if(next){
    const diff=Date.parse(next.net)-now;
    const vehicle=next.rocket?.configuration?.name||next.name.split(' | ')[0];
    add('launch','Launch',vehicle+' · Target '+eta(diff),'/launches/'+(next.id?'?launch='+encodeURIComponent(next.id):''),diff<hour?2:0);
  }
  const wind=current(feeds,'wind',now)?.value;
  if(Number.isFinite(wind)&&wind>0)add('wind','Solar','Solar wind · '+Math.round(wind)+' km/s','/space-weather/');
  const crew=list(current(feeds,'crew',now)?.data);
  if(crew.length)add('crew','Crew',crew.length+(crew.length===1?' person':' people')+' in space','/space-stations/');
  const flyby=flybys(list(current(feeds,'approaches',now)?.data).filter(Boolean),now)[0];
  if(flyby)add('flyby','Flyby',flyby.name+' · '+(flyby.distance*ld).toFixed(2)+' lunar distances','/near-earth-objects/?object='+encodeURIComponent(flyby.name));
  return items.sort((a,b)=>b.priority-a.priority);
}

// Interrupt the rotation on a new alert. Keep the launch strip pinned during
// the Artemis launch window unless the viewer explicitly browses other items.
export function selectActivity(items,previous,now,{manual=false,hold=false}={}){
  if(!items.length)return null;
  const index=items.findIndex(item=>item.id===previous?.id);
  const first=items[0];
  const current=items[index];
  const alert=first.priority>0?first.id+first.priority:'';
  const select=item=>({id:item.id,until:now+10000,alert});
  if(manual)return select(items[(index+1)%items.length]);
  if(!current)return select(first);
  if(hold)return {...previous,until:now+10000};
  if(alert&&alert!==previous.alert)return select(first);
  if(now<previous.until)return previous;
  if(first.priority===3)return select(first);
  return select(items[(index+1)%items.length]);
}
