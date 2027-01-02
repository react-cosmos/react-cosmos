import { createFixtureInputsApi } from './createFixtureInputsApi.js';

it('returns default values', () => {
  const { inputs } = createFixtureInputsApi({});
  expect(inputs.string('name', { defaultValue: 'Maggie' })).toBe('Maggie');
  expect(inputs.number('year', { defaultValue: 2026 })).toBe(2026);
  expect(inputs.boolean('desc', { defaultValue: false })).toBe(false);
  expect(inputs.date('date', { defaultValue: '2026-01-31' })).toBe(
    '2026-01-31'
  );
  expect(inputs.select('currency', { options: ['EUR', 'USD'] })).toBe('EUR');
});

it('returns current values and input state', () => {
  const { inputs, finish } = createFixtureInputsApi({
    year: 2025,
    currency: 'USD',
  });
  expect(inputs.number('year', { defaultValue: 2026, min: 2020 })).toBe(2025);
  expect(
    inputs.select('currency', { options: ['EUR', 'USD'], shared: true })
  ).toBe('USD');
  expect(finish()).toEqual({
    year: {
      type: 'number',
      min: 2020,
      defaultValue: 2026,
      currentValue: 2025,
    },
    currency: {
      type: 'select',
      options: ['EUR', 'USD'],
      defaultValue: 'EUR',
      currentValue: 'USD',
      shared: true,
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
