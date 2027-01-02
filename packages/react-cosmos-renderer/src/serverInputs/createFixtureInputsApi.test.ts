import { createValue } from 'react-cosmos-core';
import { createFixtureInputsApi } from './createFixtureInputsApi.js';

it('returns default values', () => {
  const { inputs } = createFixtureInputsApi({});
  expect(inputs.string('name', { defaultValue: 'Maggie' })).toBe('Maggie');
  expect(inputs.number('year', { defaultValue: 2026 })).toBe(2026);
  expect(inputs.boolean('desc', { defaultValue: false })).toBe(false);
  expect(inputs.select('currency', { options: ['EUR', 'USD'] })).toBe('EUR');
});

it('returns current values and declared input state', () => {
  const { inputs, finish } = createFixtureInputsApi({
    year: 2025,
    currency: 'USD',
  });
  expect(inputs.number('year', { defaultValue: 2026 })).toBe(2025);
  expect(inputs.select('currency', { options: ['EUR', 'USD'] })).toBe('USD');
  expect(finish()).toEqual({
    year: {
      type: 'standard',
      defaultValue: createValue(2026),
      currentValue: createValue(2025),
    },
    currency: {
      type: 'select',
      options: ['EUR', 'USD'],
      defaultValue: 'EUR',
      currentValue: 'USD',
    },
  });
});

it('throws when select has no options', () => {
  const { inputs } = createFixtureInputsApi({});
  expect(() => inputs.select('currency', { options: [] })).toThrow(
    'No options provided to fixture input "currency"'
  );
});

it('throws when an input is declared too late', () => {
  const { inputs, finish } = createFixtureInputsApi({});
  finish();
  expect(() => inputs.number('year', { defaultValue: 2026 })).toThrow(
    'Fixture input "year" was declared too late'
  );
});
