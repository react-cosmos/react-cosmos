import fs from 'node:fs';
import { getCanaryBump } from './getCanaryBump.js';

// Prints the bump type that the canary workflow passes to lerna publish
const { version } = readJson('lerna.json');
const { nextVersion } = readJson('package.json');
console.log(getCanaryBump(version, nextVersion));

function readJson(relPath: string) {
  const url = new URL(`../${relPath}`, import.meta.url);
  return JSON.parse(fs.readFileSync(url, 'utf8'));
}
