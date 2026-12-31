const exact = row => ['Minute','Second'].includes(row.precision);
export const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
export const escape = s => String(s||'').replaceAll('\\','\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,c=>'\\'+c);
export function fold(line) {
  const encoder=new TextEncoder();
  let size=0,out='';
  for(const c of line){
    const bytes=encoder.encode(c).length;
    if(size+bytes>75){out+='\r\n ';size=1;}
    out+=c;size+=bytes;
  }
  return out;
}
export function timed(row) {
  return exact(row)&&Number.isFinite(Date.parse(row.net))&&!/determined|hold|delayed|cancel|scrub/i.test(row.status);
}
export function calendar(rows,now=Date.now()) {
  const entries=rows.filter(r=>timed(r)&&Date.parse(r.net)>now&&r.id&&/^[a-z0-9-]+$/i.test(r.id));
  if(!entries.length)return null;
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MissionCtrl.no//Launch schedule//EN','CALSCALE:GREGORIAN'];
  for(const row of entries){
    const start=Date.parse(row.net);
    lines.push('BEGIN:VEVENT','UID:'+row.id+'@missionctrl.no','DTSTAMP:'+stamp(now),'DTSTART:'+stamp(start),
      'SUMMARY:'+escape(row.name),'LOCATION:'+escape(row.site),'STATUS:TENTATIVE',
      'DESCRIPTION:'+escape('Launch target · '+row.status+'. Recheck the schedule before launch.'),
      'URL:https://missionctrl.no/launches/?launch='+row.id,'END:VEVENT');
  }
  lines.push('END:VCALENDAR','');
  return lines.map(fold).join('\r\n');
}
export function change(old,row) {
  if(!old)return '';
  const items=[];
  if(old.net!==row.net||old.precision!==row.precision)items.push('Target changed');
  if(old.status!==row.status)items.push('Status changed');
  if(old.site!==row.site)items.push('Site changed');
  return items.join(' · ');
}
