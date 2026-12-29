import { getCanaryBump, getCanaryRelease } from './getCanaryBump.js';

it('returns patch without a next version', () => {
  expect(getCanaryBump('7.5.1')).toBe('patch');
});

it('returns the bump that leads to the next version', () => {
  expect(getCanaryBump('7.5.1', '8.0.0')).toBe('major');
  expect(getCanaryBump('7.5.1', '7.6.0')).toBe('minor');
  expect(getCanaryBump('7.5.1', '7.5.2')).toBe('patch');
});

it('returns patch once the next version is released', () => {
  expect(getCanaryBump('8.0.0', '8.0.0')).toBe('patch');
  expect(getCanaryBump('8.0.1', '8.0.0')).toBe('patch');
});

// Lerna turns a prerelease into its release with a patch bump
it('returns patch from a prerelease of the next version', () => {
  expect(getCanaryBump('8.0.0-alpha.0', '8.0.0')).toBe('patch');
});

it('fails when the next version is more than one bump ahead', () => {
  const error = "isn't the next major, minor or patch after 7.5.1";
  expect(() => getCanaryBump('7.5.1', '9.0.0')).toThrow(error);
  expect(() => getCanaryBump('7.5.1', '8.1.0')).toThrow(error);
});

it('fails when the next version is not a plain version', () => {
  const error = 'expected x.y.z';
  expect(() => getCanaryBump('7.5.1', '8.0.0-beta.1')).toThrow(error);
  expect(() => getCanaryBump('7.5.1', 'major')).toThrow(error);
});

it('returns the release that canaries are a prerelease of', () => {
  expect(getCanaryRelease('7.5.1')).toBe('7.5.2');
  expect(getCanaryRelease('7.5.1', '8.0.0')).toBe('8.0.0');
  expect(getCanaryRelease('8.0.0', '8.0.0')).toBe('8.0.1');
});

it('returns the release from a prerelease of it', () => {
  expect(getCanaryRelease('8.0.0-alpha.0', '8.0.0')).toBe('8.0.0');
  expect(getCanaryRelease('7.6.0-alpha.0', '8.0.0')).toBe('8.0.0');
});
