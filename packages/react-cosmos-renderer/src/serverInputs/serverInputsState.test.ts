import { createValue } from 'react-cosmos-core';
import { mergeServerInputs, setServerInputValue } from './serverInputsState.js';

function createYear(defaultValue: number, currentValue = defaultValue) {
  return {
    type: 'standard' as const,
    defaultValue: createValue(defaultValue),
    currentValue: createValue(currentValue),
  };
}

const currency = {
  type: 'select' as const,
  options: ['EUR', 'USD'],
  defaultValue: 'EUR',
  currentValue: 'EUR',
};

it('sets input value', () => {
  expect(setServerInputValue(createYear(2026), 2025)).toEqual(
    createYear(2026, 2025)
  );
  expect(setServerInputValue(currency, 'USD')).toEqual({
    ...currency,
    currentValue: 'USD',
  });
});

it("uses the default value when the new one doesn't fit", () => {
  const year = createYear(2026, 2025);
  expect(setServerInputValue(year, '2024')).toEqual(createYear(2026));
  expect(setServerInputValue(year, undefined)).toEqual(createYear(2026));
  const usd = { ...currency, currentValue: 'USD' };
  expect(setServerInputValue(usd, 'GBP')).toEqual(currency);
});

const number = {
  type: 'number' as const,
  min: 1,
  max: 5,
  defaultValue: 3,
  currentValue: 3,
};
const date = {
  type: 'date' as const,
  max: '2025-12-31',
  defaultValue: '2025-01-01',
  currentValue: '2025-01-01',
};

it.each([
  [number, 5, 5],
  [number, 6, 3],
  [number, Infinity, 3],
  [date, '2024-02-29', '2024-02-29'],
  [date, '2025-02-30', '2025-01-01'],
  [date, '2026-01-01', '2025-01-01'],
])('sets %o to %o', (input, value, expected) => {
  expect(setServerInputValue(input, value).currentValue).toBe(expected);
});

it('accepts grouped select options', () => {
  const options = [
    { group: 'Europe', options: ['EUR'] },
    { group: 'America', options: ['USD'] },
  ];
  const grouped = { ...currency, options };
  expect(setServerInputValue(grouped, 'USD')).toEqual({
    ...grouped,
    currentValue: 'USD',
  });
});

it('keeps changed values when merging inputs', () => {
  const incoming = { year: createYear(2026, 2025), currency };
  const prev = { year: createYear(2026, 2024), removed: createYear(1) };
  expect(mergeServerInputs(incoming, prev)).toEqual({
    year: createYear(2026, 2024),
    currency,
  });
});

it('follows the new default of unchanged inputs', () => {
  expect(
    mergeServerInputs({ year: createYear(2027) }, { year: createYear(2026) })
  ).toEqual({ year: createYear(2027) });
});
