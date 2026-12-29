import fs from 'node:fs';
import { getCanaryRelease } from './getCanaryBump.js';
import { packages } from './shared.js';

// Canary versions are prereleases, which peer ranges like ">=8" don't match.
// So peer dependencies on Cosmos packages are widened to accept canaries of
// the release being prepared, and anything after it. Only used for publishing
// canaries, the repo keeps the ranges of the last release.
const { version } = readJson('lerna.json');
const { nextVersion } = readJson('package.json');
const range = `>=${getCanaryRelease(version, nextVersion)}-0`;

for (const pkg of packages) {
  const relPath = `packages/${pkg}/package.json`;
  const manifest = readJson(relPath);
  const peers: Record<string, string> = manifest.peerDependencies ?? {};
  const names = Object.keys(peers).filter(isCosmosPackage);
  if (names.length === 0) continue;

  names.forEach(name => (peers[name] = range));
  writeJson(relPath, manifest);
  console.log(`${pkg}: ${names.map(name => `${name}@${range}`).join(', ')}`);
}

function isCosmosPackage(name: string) {
  return (packages as string[]).includes(name);
}

function readJson(relPath: string) {
  return JSON.parse(fs.readFileSync(getUrl(relPath), 'utf8'));
}

function writeJson(relPath: string, data: unknown) {
  fs.writeFileSync(getUrl(relPath), JSON.stringify(data, null, 2) + '\n');
}

function getUrl(relPath: string) {
  return new URL(`../${relPath}`, import.meta.url);
}
