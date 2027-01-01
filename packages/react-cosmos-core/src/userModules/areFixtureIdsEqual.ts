import type { FixtureId } from './fixtureTypes.js';

type MaybeFixtureId = FixtureId | null | undefined;

// A missing name is the same as an undefined one, but not as an empty string,
// which is a valid fixture name
export function areFixtureIdsEqual(a: MaybeFixtureId, b: MaybeFixtureId) {
  return a?.path === b?.path && a?.name === b?.name;
}
