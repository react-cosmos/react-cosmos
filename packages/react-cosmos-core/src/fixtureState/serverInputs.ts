import { isEqual } from '../utils/isEqual.js';
import type { InputFixtureState, InputsFixtureState } from './inputsTypes.js';
import type { FixtureStatePrimitiveValue } from './types.js';

export type ServerInputFixtureState = InputFixtureState & {
  // Shared values carry over to other fixtures that declare the same input
  shared?: boolean;
};

export type ServerInputsFixtureState = Record<string, ServerInputFixtureState>;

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
  return typeof currentValue === 'object'
    ? // Server inputs only have primitive values
      ((currentValue as FixtureStatePrimitiveValue).data as ServerInputValue)
    : currentValue;
}

export function resetInput<T extends InputFixtureState>(input: T): T {
  return { ...input, currentValue: input.defaultValue };
}
