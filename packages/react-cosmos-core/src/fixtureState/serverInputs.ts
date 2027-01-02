import { isEqual } from '../utils/isEqual.js';
import type { InputFixtureState, InputsFixtureState } from './inputsTypes.js';
import type { FixtureStatePrimitiveValue } from './types.js';

export type ServerInputValue = string | number | boolean;

// Only values that differ from their defaults are included
export type ServerInputValues = Record<string, ServerInputValue>;

export function getServerInputValues(
  inputs: InputsFixtureState
): ServerInputValues {
  const values: ServerInputValues = {};
  for (const [name, input] of Object.entries(inputs)) {
    const value = getServerInputValue(input);
    if (!isEqual(value, getServerInputValue(resetInput(input))))
      values[name] = value;
  }
  return values;
}

export function getServerInputValue({ currentValue }: InputFixtureState) {
  return typeof currentValue === 'string'
    ? currentValue
    : // Server inputs only have primitive values
      ((currentValue as FixtureStatePrimitiveValue).data as ServerInputValue);
}

export function resetInput<T extends InputFixtureState>(input: T): T {
  return { ...input, currentValue: input.defaultValue };
}
