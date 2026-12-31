import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { collectLaunchLibraryFeed, launchLibraryFeeds } from '../functions/space-data.js';

import {retainWebcasts} from '../artemis-live/schedule.js';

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
    const next = await collectLaunchLibraryFeed(name);
    if (name === 'events') next.recent = retainWebcasts(previous[name], next);
    previous[name] = next;
    successes++;
    console.log(name, previous[name].data.length, 'records');
  } catch (error) {
    console.error(name, error.message, '· previous snapshot retained');
    if (error.retryIn) break;
  }
}
if (successes) await writeFile(destination, JSON.stringify(previous, null, 2) + '\n');

if (!successes) process.exitCode = 1;
