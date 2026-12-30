import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const names = { QUA:'Quadrantids', LYR:'April Lyrids', ETA:'Eta Aquariids', PER:'Perseids',
  DRA:'Draconids', ORI:'Orionids', LEO:'Leonids', GEM:'Geminids', URS:'Ursids' };
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

// IMO Working List of Visual Meteor Showers, one line per shower in Poppler's layout mode.
// Skip the solar longitude column. The following signed pair is the radiant at maximum.
export function parseCalendar(text, year) {
  if (!text.includes(year+' Meteor Shower Calendar')) throw new Error('Calendar edition mismatch');
  const rows = new Map();
  const pattern = /\(\d{3} ([A-Z]{3})\)\s+\w{3} \d{2}[–-]\w{3} \d{2}\s+(\w{3}) (\d{2})\s+\d+\s*◦(?:\.\s*\d+)?\s+(\d+)◦\s+([+-]\d+)◦\s+\d+\s+[\d.]+\s+(\d+\+?|Var)\s*$/;
  for (const line of text.replaceAll('−','-').replaceAll('°','◦').split('\n')) {
    const match = pattern.exec(line);
    if (!match || !Object.hasOwn(names,match[1])) continue;
    const [,code,month,day,ra,dec,zhr] = match;
    const date = new Date(Date.UTC(year,months.indexOf(month),Number(day)));
    if (rows.has(code) || date.getUTCMonth() !== months.indexOf(month) || date.getUTCDate() !== +day ||
      +ra >= 360 || Math.abs(+dec) > 90) throw new Error('Invalid row '+code);
    rows.set(code,{ name:names[code], date:date.toISOString().slice(0,10), ra:+ra, dec:+dec, zhr });
  }
  if (rows.size !== Object.keys(names).length) throw new Error('Incomplete meteor table for '+year);
  return [...rows.values()].sort((a,b)=>a.date.localeCompare(b.date));
}

async function update(file) {
  const year = new Date().getUTCFullYear();
  const years = existsSync(file) ? JSON.parse(readFileSync(file,'utf8')) : {};
  for (const edition of [year,year+1]) {
    const response = await fetch('https://www.imo.net/files/meteor-shower/cal'+edition+'.pdf',
      {signal:AbortSignal.timeout(30000)});
    if (edition>year && [403,404].includes(response.status)) continue;
    if (!response.ok) throw new Error('IMO HTTP '+response.status);
    const input = Buffer.from(await response.arrayBuffer());
    if (edition>year && !input.toString('ascii',0,5).startsWith('%PDF-')) continue;
    const text = execFileSync('pdftotext',['-layout','-','-'],{input,encoding:'utf8',timeout:30000});
    years[edition] = parseCalendar(text,edition);
  }
  writeFileSync(file,JSON.stringify(years,null,2)+'\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await update(process.argv[2]);
