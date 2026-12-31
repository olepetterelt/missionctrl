import {stamp,escape,fold} from '../launches/calendar.js';
import {bearing} from './prediction.js';

export function passEvent(row,pass,place){
  const {peak,start,end}=pass;
  const window=pass.windows[0];
  const note=window?'Possible sighting from '+stampText(window.start)+' to '+stampText(window.end)+'.':'No favorable lighting predicted.';
  return {
    start,end,target:row.name.slice(0,80)+' pass',
    notes:place+' · Above 10° from '+bearing(pass.points[0].az)+' to '+bearing(pass.points.at(-1).az)+
      '. Peak '+Math.round(peak.el)+'° '+bearing(peak.az)+' at '+stampText(peak.time)+'. '+note+' Recheck timing before observing.'
  };
}
const stampText=t=>new Date(t).toISOString().slice(0,19).replace('T',' ')+' UTC';
export function calendar(event,id,now=Date.now()){
  if(!Number.isSafeInteger(id)||id<1||!(event.start<event.end)||event.end<=now)return null;
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MissionCtrl.no//Satellite Planner//EN',
    'BEGIN:VEVENT','UID:pass-'+id+'-'+event.start+'@missionctrl.no','DTSTAMP:'+stamp(now),
    'DTSTART:'+stamp(event.start),'DTEND:'+stamp(event.end),'SUMMARY:'+escape(event.target),
    'DESCRIPTION:'+escape(event.notes),'STATUS:TENTATIVE',
    'URL:https://missionctrl.no/satellites/?sat='+id+'#planner','END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n');
}
