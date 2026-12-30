export function delayAt({start,seconds},now) {
  const f=(now-start)/3600000;
  if(!(f>=0&&f<=1)||seconds?.length!==2||!seconds.every(n=>Number.isFinite(n)&&n>0))return null;
  return seconds[0]*(1-f)+seconds[1]*f;
}
export function duration(seconds) {
  if(seconds<60)return seconds.toFixed(2)+' s';
  const s=Math.round(seconds);
  return (s>=3600?Math.floor(s/3600)+' h ':'')+Math.floor(s%3600/60)+' m '+s%60+' s';
}
export function pointing(az,el) {
  const r=1-el/90,angle=az*Math.PI/180;
  return [r*Math.sin(angle),-r*Math.cos(angle)];
}
export function bitrate(bps) {
  if(!bps)return '—';
  const scale=bps>=1e6?1e6:bps>=1000?1000:1;
  return +(bps/scale).toPrecision(4)+(scale===1e6?' Mbps':scale===1000?' kbps':' bps');
}
