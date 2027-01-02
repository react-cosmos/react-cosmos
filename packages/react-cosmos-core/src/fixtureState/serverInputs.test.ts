import { createValue } from './createValues.js';
import { getServerInputValues } from './serverInputs.js';

function createInput(defaultValue: number, currentValue = defaultValue) {
  return {
    type: 'standard' as const,
    defaultValue: createValue(defaultValue),
    currentValue: createValue(currentValue),
  };
}

it('only returns values that differ from their defaults', () => {
  expect(
    getServerInputValues({
      year: createInput(2026, 2025),
      month: createInput(1),
      limit: createInput(NaN),
    })
  ).toEqual({ year: 2025 });
});
