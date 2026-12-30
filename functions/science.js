// Dedicated specialist-page sources. Keep the small dashboard snapshots unchanged.
const raw='https://mars.nasa.gov/';
const tap='https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=';
const query='select pl_name,hostname,pl_rade,pl_bmasse,pl_bmassprov,pl_orbper,pl_orbsmax,pl_eqt,pl_insol,sy_dist,discoverymethod,disc_year,st_rad,pl_bmasselim,pl_radelim from pscomppars';
const number=x=>/^-?\d+(\.\d+)?$/.test(x??'')?Number(x):null;
function photo(url){
  try {
    const u=new URL(url);
    if(u.protocol==='https:' && (u.hostname==='nasa.gov'||u.hostname.endsWith('.nasa.gov')))return u.href;
  }catch{}
  return null;
}
export function pictures(data,sol){
  const list=data.items??data.images;
  if(!Array.isArray(list))throw Error('Missing gallery');
  const rows=[];
  const seen=new Set();
  for(const r of list){
    const original=photo(r.image_files?.full_res)||photo(r.https_url)||photo(r.url)||photo(r.image_files?.medium);
    if(!original || seen.has(original) || !Number.isInteger(number(r.sol)) || (sol!==null && +r.sol!==sol))continue;
    seen.add(original);
    const date=r.date_taken_utc||r.date_taken;
    const lmst=r.date_taken_mars||r.extended?.lmst||'';
    const time=date?Date.parse(date+(/Z$|[+-]\d\d:\d\d$/.test(date)?'':'Z')):null;
    rows.push({original,thumb:photo(r.image_files?.small)||original,image:photo(r.image_files?.medium)||original,
      camera:r.camera?.instrument||r.instrument||'Unspecified',sol:+r.sol,time,
      local:lmst.match(/M(\d\d:\d\d:\d\d)/)?.[1],credit:r.image_credit||r.credit||'NASA/JPL-Caltech',id:r.imageid||original.split('/').pop()});
  }
  return rows.sort((a,b)=>b.time-a.time);
}
export function climate(data){
  return data.soles.flatMap(r=>{
    const sol=number(r.sol);
    if(sol===null||!/^\d{4}-\d{2}-\d{2}$/.test(r.terrestrial_date))return [];
    const values=[r.min_temp,r.max_temp,r.pressure,r.wind_speed,r.wind_direction,r.ls].map(number);
    if(values.slice(0,4).every(n=>n===null))return [];
    return [[sol,r.terrestrial_date,...values]];
  }).sort((a,b)=>a[0]-b[0]);
}
export function planets(data){
  const seen=new Set(), rows=[];
  for(const r of data) {
    if(!r.pl_name || !r.hostname || seen.has(r.pl_name))continue;
    seen.add(r.pl_name);
    const positive=x=>Number.isFinite(x)&&x>0?x:null;
    rows.push([r.pl_name,r.hostname,r.pl_radelim?null:positive(r.pl_rade),r.pl_bmasselim?null:positive(r.pl_bmasse),
      r.pl_bmassprov,positive(r.pl_orbper),positive(r.pl_orbsmax),positive(r.pl_eqt),positive(r.pl_insol),
      positive(r.sy_dist),r.discoverymethod,r.disc_year,positive(r.st_rad)]);
  }
  return rows.sort((a,b)=>b[11]-a[11]||a[0].localeCompare(b[0]));
}
export async function onRequestGet({request}) {
  const params=new URL(request.url).searchParams;
  const feed=params.get('feed');
  if(['page','sol'].some(key=>params.has(key)&&!/^\d+$/.test(params.get(key))))return new Response(null,{status:400});
  const sol=params.has('sol')?Number(params.get('sol')):null;
  const page=Number(params.get('page')||0);
  if(!Number.isInteger(page)||page<0||page>99||sol!==null&&(!Number.isInteger(sol)||sol<0||sol>9999))return new Response(null,{status:400});
  const size=60;
  let url,ttl=1800;
  if(feed==='curiosity'){
    url=raw+'api/v1/raw_image_items/?order=sol+desc&per_page='+size+'&page='+page+'&mission=msl'+(sol===null?'':'&condition_1='+sol+':sol:eq');
  }else if(feed==='perseverance'){
    url=raw+'rss/api/?feed=raw_images&category=mars2020&feedtype=json&ver=1.2&num='+size+'&page='+(sol===null?page:0)+'&order=sol+desc'+(sol===null?'':'&sol='+sol);
  }else if(feed==='climate'){
    url=raw+'rss/api/?feed=weather&category=msl&feedtype=json';ttl=21600;
  }else if(feed==='planets'){
    url=tap+encodeURIComponent(query)+'&format=json';ttl=86400;
  }else return new Response(null,{status:404});
  try{
    const response=await fetch(url,{signal:AbortSignal.timeout(18000),cf:{cacheEverything:true,cacheTtlByStatus:{200:ttl,'201-599':-1}}});
    if(!response.ok)throw Error('Upstream');
    const data=await response.json();
    let rows,more=false;
    if(feed==='planets'||feed==='climate'){
      rows=feed==='planets'?planets(data):climate(data);
      if(rows.length<1000)throw Error('Incomplete table');
    }else{
      rows=pictures(data,sol);
      if(feed==='perseverance' && sol!==null){
        more=rows.length>(page+1)*size;
        rows=rows.slice(page*size,(page+1)*size);
      }else more=rows.length===size && (data.more??true);
    }
    return Response.json({updated:Date.parse(response.headers.get('date'))||Date.now(),rows,more:page<99&&more},
      {headers:{'Cache-Control':'public, max-age='+ttl+', stale-if-error=86400'}});
  }catch{return Response.json({error:'NASA source unavailable'},{status:502,headers:{'Cache-Control':'no-store'}});}
}
