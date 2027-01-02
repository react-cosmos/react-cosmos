import type { InputFixtureState, InputsFixtureState } from 'react-cosmos-core';
import {
  createValue,
  getServerInputValue,
  getServerInputValues,
  mapValues,
  resetInput,
} from 'react-cosmos-core';

// Uses the default value when the new one doesn't fit the input. Values can come
// from a URL edited by hand or from before the fixture was edited.
export function setServerInputValue(
  input: InputFixtureState,
  value: unknown
): InputFixtureState {
  const defaultInput = resetInput(input);
  if (typeof value !== typeof getServerInputValue(defaultInput))
    return defaultInput;

  switch (input.type) {
    case 'standard':
      return { ...input, currentValue: createValue(value) };
    case 'select': {
      const options = input.options.flatMap(o =>
        typeof o === 'string' ? [o] : o.options
      );
      return options.includes(value as string)
        ? { ...input, currentValue: value as string }
        : defaultInput;
    }
    case 'number':
      return Number.isFinite(value) && isInRange(input, value as number)
        ? { ...input, currentValue: value as number }
        : defaultInput;
    case 'date':
      return isDate(value as string) && isInRange(input, value as string)
        ? { ...input, currentValue: value as string }
        : defaultInput;
  }
}

// Keeps values changed since the server started rendering. Inputs that have
// their default value follow the fixture when the default changes.
export function mergeServerInputs(
  incomingInputs: InputsFixtureState,
  prevInputs: InputsFixtureState
): InputsFixtureState {
  const prevValues = getServerInputValues(prevInputs);
  return mapValues(incomingInputs, (input, name) =>
    name in prevInputs ? setServerInputValue(input, prevValues[name]) : input
  );
}

function isInRange<T extends string | number>(
  { min, max }: { min?: T; max?: T },
  value: T
) {
  return (
    (min === undefined || value >= min) && (max === undefined || value <= max)
  );
}

function isDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return !isNaN(+date) && date.toISOString().slice(0, 10) === value;
}
