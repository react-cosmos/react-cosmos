import fs from 'node:fs';
import { getCanaryRelease } from './getCanaryBump.js';
import { packages } from './shared.js';

// Canaries are prereleases, which ranges like ">=7" don't match. Widen peer
// ranges on Cosmos packages to accept canaries of the upcoming release and
// anything after it
const { version } = readJson('lerna.json');
const { nextVersion } = readJson('package.json');
const range = `>=${getCanaryRelease(version, nextVersion)}-0`;

for (const pkg of packages) {
  const relPath = `packages/${pkg}/package.json`;
  const manifest = readJson(relPath);
  const peers: Record<string, string> = manifest.peerDependencies ?? {};
  const names = Object.keys(peers).filter(name =>
    (packages as string[]).includes(name)
  );
  if (names.length === 0) continue;

  for (const name of names) peers[name] = range;
  writeJson(relPath, manifest);
  console.log(`${pkg}: ${names.map(name => `${name}@${range}`).join(', ')}`);
}

function readJson(relPath: string) {
  const url = new URL(`../${relPath}`, import.meta.url);
  return JSON.parse(fs.readFileSync(url, 'utf8'));
}

function writeJson(relPath: string, data: unknown) {
  const url = new URL(`../${relPath}`, import.meta.url);
  fs.writeFileSync(url, JSON.stringify(data, null, 2) + '\n');
}
