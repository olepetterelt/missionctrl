import {byName} from './model.js';
import {identify} from '../space-stations/catalog.js';

spaceData.watch('crew', 30, payload => {
  const people = payload?.data;
  const list = document.getElementById('crew-list');
  const status = document.getElementById('crew-status');
  spaceData.status(status, payload);
  document.getElementById('human-n').textContent = people?.length ?? '—';
  document.getElementById('human-big').textContent = people?.length ?? '—';
  const groups = new Map();
  for (const person of people ?? []) {
    const key = person.station || 'Other spacecraft / station unlisted';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(person);
  }
  list.replaceChildren(...[...groups].map(([station, members]) => {
    const group = feedElement('div', 'crew-mission', '');
    const id=identify(station);
    const heading = feedElement('div','crew-label',id?'':station);
    if(id){
      const link=feedElement('a','',station+' →');
      link.href='/space-stations/?station='+id;
      heading.append(link);
    }
    const chips = feedElement('div', 'crew-chips', '');
    members.forEach(person => {
      const profile=byName(person.name);
      const chip = feedElement(profile?'a':'div', 'crew-chip', '');
      if(profile)chip.href='/astronauts/?item='+encodeURIComponent(profile.name);
      chip.style.borderLeftColor = 'var(--blue)';
      chip.append(feedElement('div', 'cn', person.name),
        feedElement('div', 'cc', [person.agency, person.role].filter(Boolean).join(' · ')));
      chips.append(chip);
    });
    group.append(heading, chips);
    return group;
  }));
  if (!people?.length) list.textContent = payload ? 'No active crew reported.' : 'Current roster unavailable.';
});
