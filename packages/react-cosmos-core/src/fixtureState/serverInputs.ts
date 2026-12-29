import { isEqual } from '../utils/isEqual.js';
import { mapValues } from '../utils/mapValues.js';
import type { InputFixtureState } from './inputsTypes.js';

export type ServerInputValue = string | number | boolean;

export type ServerInputFixtureState = InputFixtureState & {
  // Shared values carry over to other fixtures that declare the same input
  shared?: boolean;
};

export type ServerInputsFixtureState = Record<string, ServerInputFixtureState>;

// Only values that differ from their defaults are included
export type ServerInputValues = Record<string, ServerInputValue>;

export function parseServerInputs(json: unknown): ServerInputValues {
  if (typeof json !== 'string') return {};
  try {
    const values = JSON.parse(json);
    return values && typeof values === 'object' ? values : {};
  } catch {
    return {};
  }
}

// Input values can come from a previously selected fixture or from a URL edited
// by hand, so they only apply if they fit the input declared by the fixture.
export function resolveServerInput(
  input: InputFixtureState,
  value: unknown
): ServerInputValue {
  const defaultValue = getDefaultServerInputValue(input);
  return isValidValue(input, defaultValue, value) ? value : defaultValue;
}

// Inputs are declared again after each server render. The user might've changed
// their values in the meantime, so those are kept as long as they still fit.
export function mergeServerInputs(
  declared: ServerInputsFixtureState,
  prevInputs: ServerInputsFixtureState = {}
): ServerInputsFixtureState {
  const prevValues = getServerInputValues(prevInputs);
  const inputs = mapValues(declared, (input, name) =>
    name in prevInputs ? setServerInputValue(input, prevValues[name]) : input
  );
  return isEqual(inputs, prevInputs) ? prevInputs : inputs;
}

export function getServerInputValues(
  inputs: ServerInputsFixtureState = {}
): ServerInputValues {
  return Object.fromEntries(
    Object.entries(inputs)
      .map(([name, input]) => [name, getServerInputValue(input)] as const)
      .filter(([n, v]) => v !== getDefaultServerInputValue(inputs[n]))
  );
}

export function getServerInputValue(input: InputFixtureState) {
  return input.type === 'standard'
    ? getPrimitive(input.currentValue)
    : input.currentValue;
}

export function getDefaultServerInputValue(input: InputFixtureState) {
  return input.type === 'standard'
    ? getPrimitive(input.defaultValue)
    : input.defaultValue;
}

function getPrimitive(value: { type: string; data?: unknown }) {
  return value.data as ServerInputValue;
}

export function setServerInputValue(
  input: ServerInputFixtureState,
  newValue: unknown
): ServerInputFixtureState {
  const value = resolveServerInput(input, newValue);
  return {
    ...input,
    currentValue:
      input.type === 'standard' ? { type: 'primitive', data: value } : value,
  } as ServerInputFixtureState;
}

function isValidValue(
  input: InputFixtureState,
  defaultValue: ServerInputValue,
  value: unknown
): value is ServerInputValue {
  if (typeof value !== typeof defaultValue) return false;

  switch (input.type) {
    case 'select':
      return input.options
        .flatMap(o => (typeof o === 'string' ? [o] : o.options))
        .includes(value as string);
    case 'number':
      return Number.isFinite(value) && isInRange(input, value as number);
    case 'date':
      return isDate(value as string) && isInRange(input, value as string);
    default:
      return true;
  }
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
