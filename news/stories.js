export const day=86400000;
export const topics={
  Artemis:/\b(?:artemis|orion spacecraft|space launch system|SLS|HLS)\b/i,
  Moon:/\b(?:lunar|moon|artemis|chang[’']?e)\b/i,
  Mars:/\b(?:mars|martian|perseverance|curiosity rover|jezero)\b/i,
  ISS:/\b(?:ISS|international space station|Expedition \d+)\b/i,
  SpaceX:/\b(?:spacex|falcon (?:9|heavy)|starship|starlink|crew dragon)\b/i,
  China:/\b(?:china|chinese|shenzhou|tiangong|long march|chang[’']?e|tianwen)\b/i,
  Launches:/\b(?:launch(?:ed|es|ing)?|liftoff|rockets?|falcon 9|starship|ariane|Vulcan)\b/i,
  Science:/\b(?:astronomy|sun|solar|asteroid\w*|comet\w*|exoplanet\w*|stars?|black hole\w*|galax\w+|webb|hubble|planet\w*|observatory|research\w*|telescope\w*|science)\b/i
};
const clean=(text,length)=>typeof text==='string'?text.replace(/\s+/g,' ').trim().slice(0,length):'';
export function normalize(row,now=Date.now()){
  const title=clean(row?.title,380),source=clean(row?.source,100);
  const time=row?.time;
  if(!title||!source||!Number.isSafeInteger(time)||time<Date.UTC(1957,9,4)||time>now+60000)return null;
  let link;
  try{link=new URL(row.url);}catch{return null;}
  if(!['http:','https:'].includes(link.protocol)||link.username||link.password||link.href.length>2048)return null;
  for(const key of [...link.searchParams.keys()])if(/^utm_|^fbclid$/i.test(key))link.searchParams.delete(key);
  const summary=clean(row.summary,360),tags=[];
  const text=title+' '+summary;
  for(const [name,match] of Object.entries(topics)){
    if(match.test(text)||(name==='Artemis'&&source==='NASA Artemis')||(name==='Science'&&source==='NASA Science'))tags.push(name);
  }
  return {title,source,time,url:link.href,summary,tags};
}
export function combine(rows,now=Date.now()){
  const articles=new Map();
  for(const row of rows){
    const item=normalize(row,now);
    if(!item)continue;
    const old=articles.get(item.url);
    if(!old)articles.set(item.url,item);
    else{
      if(item.source==='NASA Artemis')old.source=item.source;
      old.tags=[...new Set([...old.tags,...item.tags])];
      if(!old.summary)old.summary=item.summary;
    }
  }
  return [...articles.values()].sort((a,b)=>b.time-a.time);
}
export function filter(rows,{query='',source='',topic='',since=0,until=Infinity}){
  const terms=query.toLowerCase().trim().split(/\s+/);
  return rows.filter(row=>{
    if(source&&source!==row.source||topic&&!row.tags.includes(topic)||row.time<since||row.time>=until)return false;
    const text=[row.title,row.source,row.summary,...row.tags].join(' ').toLowerCase();
    return terms.every(t=>t==='iss'?row.tags.includes('ISS'):text.includes(t));
  });
}
export function endpoint(date,offset=0){
  const link=new URL('https://api.spaceflightnewsapi.net/v4/articles/?limit=60&format=json');
  if(date){
    const time=Date.parse(date+'T00:00:00Z');
    if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date)throw Error('Invalid archive date');
    link.searchParams.set('published_at_gte',date+'T00:00:00Z');
    link.searchParams.set('published_at_lt',new Date(time+day).toISOString().slice(0,10)+'T00:00:00Z');
  }
  if(offset)link.searchParams.set('offset',offset);
  return link.href;
}
