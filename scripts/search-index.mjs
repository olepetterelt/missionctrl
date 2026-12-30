// Refresh the search index after adding a profile to an inline catalog.
import { readFileSync, writeFileSync } from 'node:fs';
const entries=[];
for(const section of ['rockets','astronauts','agencies','missions','planets']){
  const source=readFileSync(section+'/index.html','utf8');
  const catalog=source.split('const '+section.toUpperCase())[1].split(/\n\s*\];/)[0];
  const pattern=section==='missions'?/\bid:\s*'[^']+',\s*title:\s*["'](.+?)["'],\s*agency:/g:/\bname:\s*'((?:\\.|[^'\\])*)'/g;
  const labels=Array.from(catalog.matchAll(pattern),m=>m[1].replaceAll("\\'","'"));
  if(!labels.length)throw Error('Missing catalog '+section);
  entries.push(...labels.map(label=>[section,label]));
}
writeFileSync('labs/profiles.json',JSON.stringify(entries,null,1)+'\n');
