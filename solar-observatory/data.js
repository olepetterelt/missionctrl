export const origin='https://services.swpc.noaa.gov';
export const channels={
  '195': ['SUVI · 195 Å','Coronal holes and hot active regions','suvi-primary-195'],
  '171': ['SUVI · 171 Å','Loops of plasma in the lower corona','suvi-primary-171'],
  '304': ['SUVI · 304 Å','Prominences above the solar limb','suvi-primary-304'],
  c2: ['LASCO · C2','SOHO blocks the bright disk to reveal the outer corona','lasco-c2'],
  north: ['Northern aurora','NOAA OVATION forecast · Northern Hemisphere','ovation_north_24h'],
  south: ['Southern aurora','NOAA OVATION forecast · Southern Hemisphere','ovation_south_24h']
};
export const stamp=t=>new Date(t).toISOString().slice(5,16).replace('T',' ')+' UTC';
export const utc=t=>Date.parse(/Z$|[+-]\d\d:\d\d$/.test(t)?t:t+'Z');
export async function read(path) {
  const response=await fetch(origin+path,{signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw new Error('NOAA unavailable');
  const rows=await response.json();
  if(!Array.isArray(rows))throw new Error('Invalid NOAA data');
  return rows;
}
export function imageList(rows,key) {
  const frames=[];
  for (const row of rows) {
    const path=row.url;
    if(typeof path!=='string' || !/^\/images\/animations\/[\w/-]+\.(png|jpg)$/.test(path)) continue;
    const date=path.match(/_e(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)\d\dZ_/) ||
      path.match(/\/(\d{4})(\d\d)(\d\d)_(\d\d)(\d\d)_c2_/);
    const end=date?Date.UTC(+date[1],date[2]-1,+date[3],+date[4],+date[5]):utc(row.time_tag);
    const start=path.match(/_s(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)\d\dZ_/);
    const begin=start?Date.UTC(+start[1],start[2]-1,+start[3],+start[4],+start[5]):end;
    const time=(begin+end)/2;
    if(Number.isFinite(time) && end>=begin)frames.push({url:origin+path,time,key,begin,end});
  }
  return frames.sort((a,b)=>a.time-b.time);
}
const catalogs=new Map();
export async function manifest(key) {
  const previous=catalogs.get(key);
  if(previous && Date.now()-previous.loaded<120000)return previous.frames;
  const rows=await read('/products/animations/'+channels[key][2]+'.json');
  const frames=imageList(rows,key);
  if(!frames.length)throw new Error('No frames');
  catalogs.set(key,{loaded:Date.now(),frames});
  return frames;
}
export function nearest(rows,time) {
  return rows.reduce((best,row)=>!best || Math.abs(row.time-time)<Math.abs(best.time-time)?row:best,null);
}
export function xrayClass(value) {
  if(!Number.isFinite(value) || value<=0)return '—';
  if(value<1e-8)return '<A1';
  const exp=Math.min(-4,Math.floor(Math.log10(value)));
  return 'ABCMX'[exp+8]+(Math.floor(value*10**(1-exp)+1e-8)/10).toFixed(1);
}
export function latest(rows,valid) {
  return Array.isArray(rows)?rows.filter(r=>r.active!==false && valid(r)).sort((a,b)=>utc(b.time_tag)-utc(a.time_tag))[0]:null;
}
