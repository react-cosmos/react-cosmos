import { areFixtureIdsEqual } from './areFixtureIdsEqual.js';

it('treats missing and undefined names as equal', () => {
  expect(
    areFixtureIdsEqual({ path: 'a.js' }, { path: 'a.js', name: undefined })
  ).toBe(true);
});

it('treats missing and empty names as different', () => {
  expect(areFixtureIdsEqual({ path: 'a.js' }, { path: 'a.js', name: '' })).toBe(
    false
  );
});
