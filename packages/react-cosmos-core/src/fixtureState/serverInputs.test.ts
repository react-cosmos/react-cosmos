import type { InputFixtureState } from './inputsTypes.js';
import {
  getServerInputValues,
  mergeServerInputs,
  parseServerInputs,
  resolveServerInput,
  setServerInputValue,
} from './serverInputs.js';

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
])('resolves %o with %o', (input, value, expected) => {
  expect(resolveServerInput(input, value)).toBe(expected);
});

it('only returns values that differ from their defaults', () => {
  const inputs = { select, boolean: setServerInputValue(boolean, true) };
  expect(getServerInputValues(inputs)).toEqual({ boolean: true });
});

describe('merging declared inputs', () => {
  const changed = setServerInputValue(number, 5);

  it('uses declared values of new inputs', () => {
    expect(mergeServerInputs({ number: changed })).toEqual({
      number: changed,
    });
  });

  it('keeps values changed since the last request', () => {
    expect(mergeServerInputs({ number }, { number: changed })).toEqual({
      number: changed,
    });
    expect(mergeServerInputs({ number: changed }, { number })).toEqual({
      number,
    });
  });

  it('uses new defaults, options and limits', () => {
    const next = { ...number, max: 4, defaultValue: 2, currentValue: 2 };
    expect(mergeServerInputs({ number: next }, { number })).toEqual({
      number: next,
    });
    expect(mergeServerInputs({ number: next }, { number: changed })).toEqual({
      number: next,
    });
  });

  it('removes inputs that are no longer declared', () => {
    expect(mergeServerInputs({ select }, { select, number })).toEqual({
      select,
    });
  });

  it('returns the previous inputs when nothing changed', () => {
    const prevInputs = { number };
    expect(mergeServerInputs({ number: { ...number } }, prevInputs)).toBe(
      prevInputs
    );
  });
});

it.each([undefined, ['{}'], 'oops', 'null', '1'])(
  'ignores malformed inputs %o',
  value => {
    expect(parseServerInputs(value)).toEqual({});
  }
);
