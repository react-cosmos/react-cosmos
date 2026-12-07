import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

type Bump = 'major' | 'minor' | 'patch';

// Canary versions are one patch ahead of the last release, unless the root
// package.json declares a "nextVersion" that's a minor or a major ahead
export function getCanaryBump(current: string, next?: string): Bump {
  const [major, minor, patch] = parseVersion(current);
  if (!next) return 'patch';

  if (!/^\d+\.\d+\.\d+$/.test(next)) {
    throw new Error(`Invalid nextVersion "${next}" (expected x.y.z)`);
  }

  // Also the case once the next version (or a prerelease of it) is released
  if (compareVersions(parseVersion(next), [major, minor, patch]) <= 0) {
    return 'patch';
  }

  const candidates: Record<Bump, string> = {
    major: `${major + 1}.0.0`,
    minor: `${major}.${minor + 1}.0`,
    patch: `${major}.${minor}.${patch + 1}`,
  };
  const bumps = Object.keys(candidates) as Bump[];
  const bump = bumps.find(b => candidates[b] === next);
  if (!bump) {
    throw new Error(
      `nextVersion ${next} isn't the next major, minor or patch after ${current}`
    );
  }

  return bump;
}

function parseVersion(version: string) {
  const match = version.match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!match) throw new Error(`Invalid version "${version}"`);

  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compareVersions(a: number[], b: number[]) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

function readJson(relPath: string) {
  const url = new URL(`../${relPath}`, import.meta.url);
  return JSON.parse(fs.readFileSync(url, 'utf8'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { version } = readJson('lerna.json');
  const { nextVersion } = readJson('package.json');
  console.log(getCanaryBump(version, nextVersion));
}
