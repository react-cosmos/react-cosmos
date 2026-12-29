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

// The release that canaries are a prerelease of (8.0.0 for
// 8.0.0-canary.<sha>.0)
export function getCanaryRelease(current: string, next?: string) {
  return bumpVersion(current, getCanaryBump(current, next));
}

// Like semver.inc, a bump from a prerelease of that same release returns the
// release (eg. a patch bump turns 8.0.0-alpha.0 into 8.0.0)
function bumpVersion(version: string, bump: Bump) {
  const [major, minor, patch] = parseVersion(version);
  const pre = version.includes('-');
  if (bump === 'major') {
    return `${pre && minor === 0 && patch === 0 ? major : major + 1}.0.0`;
  }
  if (bump === 'minor') {
    return `${major}.${pre && patch === 0 ? minor : minor + 1}.0`;
  }
  return `${major}.${minor}.${pre ? patch : patch + 1}`;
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
