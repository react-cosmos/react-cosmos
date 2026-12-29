type Bump = 'major' | 'minor' | 'patch';

// Canary versions are one patch ahead of the last release, unless the root
// package.json declares a "nextVersion" that's a minor or a major ahead
export function getCanaryBump(current: string, next?: string): Bump {
  if (!next) return 'patch';

  if (!/^\d+\.\d+\.\d+$/.test(next)) {
    throw new Error(`Invalid nextVersion "${next}" (expected x.y.z)`);
  }

  // Also the case once the next version (or a prerelease of it) is released
  if (compareVersions(parseVersion(next), parseVersion(current)) <= 0) {
    return 'patch';
  }

  const bumps: Bump[] = ['major', 'minor', 'patch'];
  const bump = bumps.find(b => bumpVersion(current, b) === next);
  if (!bump) {
    throw new Error(
      `nextVersion ${next} isn't the next major, minor or patch after ${current}`
    );
  }

  return bump;
}

// The release that canary versions are a prerelease of (eg. 8.0.0 for
// 8.0.0-canary.<sha>.0)
export function getCanaryRelease(current: string, next?: string) {
  return bumpVersion(current, getCanaryBump(current, next));
}

function bumpVersion(version: string, bump: Bump) {
  const [major, minor, patch] = parseVersion(version);
  if (bump === 'major') return `${major + 1}.0.0`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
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
