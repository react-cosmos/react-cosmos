import { isEqual } from '../utils/isEqual.js';
import { mapValues } from '../utils/mapValues.js';
import type { InputFixtureState } from './inputsTypes.js';

export type FixtureParamValue = string | number | boolean;

export type FixtureParamState = InputFixtureState & {
  // Shared values carry over to other fixtures that declare the same param
  shared?: boolean;
};

export type FixtureParamsState = Record<string, FixtureParamState>;

// Only values that differ from their defaults are included
export type FixtureParamValues = Record<string, FixtureParamValue>;

export function parseFixtureParams(json: unknown): FixtureParamValues {
  if (typeof json !== 'string') return {};
  try {
    const values = JSON.parse(json);
    return values && typeof values === 'object' ? values : {};
  } catch {
    return {};
  }
}

// Param values can come from a previously selected fixture or from a URL edited
// by hand, so they only apply if they fit the param declared by the fixture.
export function resolveFixtureParam(
  param: InputFixtureState,
  value: unknown
): FixtureParamValue {
  const defaultValue = getDefaultFixtureParamValue(param);
  return isValidValue(param, defaultValue, value) ? value : defaultValue;
}

// Params are declared again after each server render. The user might've changed
// their values in the meantime, so those are kept as long as they still fit.
export function mergeFixtureParams(
  declared: FixtureParamsState,
  prevParams: FixtureParamsState = {}
): FixtureParamsState {
  const prevValues = getFixtureParamValues(prevParams);
  const params = mapValues(declared, (param, name) =>
    name in prevParams ? setFixtureParamValue(param, prevValues[name]) : param
  );
  return isEqual(params, prevParams) ? prevParams : params;
}

export function getFixtureParamValues(
  params: FixtureParamsState = {}
): FixtureParamValues {
  return Object.fromEntries(
    Object.entries(params)
      .map(([name, param]) => [name, getFixtureParamValue(param)] as const)
      .filter(([n, v]) => v !== getDefaultFixtureParamValue(params[n]))
  );
}

export function getFixtureParamValue(param: InputFixtureState) {
  return param.type === 'standard'
    ? getPrimitive(param.currentValue)
    : param.currentValue;
}

export function getDefaultFixtureParamValue(param: InputFixtureState) {
  return param.type === 'standard'
    ? getPrimitive(param.defaultValue)
    : param.defaultValue;
}

function getPrimitive(value: { type: string; data?: unknown }) {
  return value.data as FixtureParamValue;
}

export function setFixtureParamValue(
  param: FixtureParamState,
  newValue: unknown
): FixtureParamState {
  const value = resolveFixtureParam(param, newValue);
  return {
    ...param,
    currentValue:
      param.type === 'standard' ? { type: 'primitive', data: value } : value,
  } as FixtureParamState;
}

function isValidValue(
  param: InputFixtureState,
  defaultValue: FixtureParamValue,
  value: unknown
): value is FixtureParamValue {
  if (typeof value !== typeof defaultValue) return false;

  switch (param.type) {
    case 'select':
      return param.options
        .flatMap(o => (typeof o === 'string' ? [o] : o.options))
        .includes(value as string);
    case 'number':
      return Number.isFinite(value) && isInRange(param, value as number);
    case 'date':
      return isDate(value as string) && isInRange(param, value as string);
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
