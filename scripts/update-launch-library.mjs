import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { collectLaunchLibraryFeed, launchLibraryFeeds } from '../functions/space-data.js';

const directory = process.argv[2] ?? '.';
const destination = path.join(directory, 'launch-library.json');
let previous = {};
try {
  previous = JSON.parse(await readFile(destination, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
let successes = 0;
for (const name of launchLibraryFeeds) {
  try {
    previous[name] = await collectLaunchLibraryFeed(name);
    successes++;
    console.log(name, previous[name].data.length, 'records');
  } catch (error) {
    console.error(name, error.message, '· previous snapshot retained');
    if (error.retryIn) break;
  }
}
if (successes) await writeFile(destination, JSON.stringify(previous, null, 2) + '\n');

try {
  const response = await fetch('https://www.jpl.nasa.gov/feeds/news/', {
    headers: { Accept: 'application/rss+xml' }, signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const xml = await response.text();
  if (xml.length > 2_000_000 || !/<rss[\s>]/i.test(xml)) throw new Error('Unexpected RSS feed');
  const items = [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].slice(0, 12);
  const headlines = [];
  for (const match of items) {
    const fields = ['title', 'link', 'pubDate'].map(name =>
      match[0].match(new RegExp('<' + name + '>([\\s\\S]*?)</' + name + '>', 'i'))?.[1]);
    if (fields.every(Boolean)) headlines.push('<item>' + fields.map((value, index) => {
      const tag = ['title', 'link', 'pubDate'][index];
      return '<' + tag + '>' + value + '</' + tag + '>';
    }).join('') + '</item>');
  }
  if (!headlines.length) throw new Error('No JPL headlines');
  const checked = '<!-- snapshot-checked: ' + Date.now() + ' -->';
  await writeFile(path.join(directory, 'jpl-news.xml'), '<?xml version="1.0"?>\n' + checked +
    '\n<rss version="2.0"><channel><title>JPL News</title>' + headlines.join('\n') + '</channel></rss>\n');
  successes++;
  console.log('JPL News', headlines.length, 'headlines');
} catch (error) {
  console.error('JPL News', error.message, '· previous snapshot retained');
}
if (!successes) process.exitCode = 1;
