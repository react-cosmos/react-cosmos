import {
  applyFixtureParamValues,
  parseFixtureParams,
  resolveFixtureParam,
} from './fixtureParams.js';
import type { InputFixtureState } from './inputsTypes.js';

const select: InputFixtureState = {
  type: 'select',
  options: [{ group: 'g', options: ['a', 'b'] }],
  defaultValue: 'a',
  currentValue: 'a',
};
const number: InputFixtureState = {
  type: 'number',
  min: 1,
  max: 5,
  defaultValue: 3,
  currentValue: 3,
};
const date: InputFixtureState = {
  type: 'date',
  max: '2025-12-31',
  defaultValue: '2025-01-01',
  currentValue: '2025-01-01',
};
const boolean: InputFixtureState = {
  type: 'standard',
  defaultValue: { type: 'primitive', data: false },
  currentValue: { type: 'primitive', data: false },
};

it.each([
  [select, 'b', 'b'],
  [select, 'c', 'a'],
  [select, 1, 'a'],
  [select, undefined, 'a'],
  [number, 5, 5],
  [number, 6, 3],
  [number, '4', 3],
  [date, '2024-02-29', '2024-02-29'],
  [date, '2025-02-30', '2025-01-01'],
  [date, '2026-01-01', '2025-01-01'],
  [date, 'soon', '2025-01-01'],
  [boolean, true, true],
  [boolean, 'true', false],
  [boolean, null, false],
])('resolves %o with %o', (param, value, expected) => {
  expect(resolveFixtureParam(param, value)).toBe(expected);
});

it('applies values to matching params', () => {
  expect(
    applyFixtureParamValues({ select, boolean }, { boolean: true, other: 'x' })
  ).toEqual({
    select,
    boolean: { ...boolean, currentValue: { type: 'primitive', data: true } },
  });
});

it.each([undefined, ['{}'], 'oops', 'null', '1'])(
  'ignores malformed params %o',
  value => {
    expect(parseFixtureParams(value)).toEqual({});
  }
);
