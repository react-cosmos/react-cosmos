import type { FixtureStateValue } from './types.js';

export type StandardInputFixtureState = {
  type: 'standard';
  defaultValue: FixtureStateValue;
  currentValue: FixtureStateValue;
};

export type SelectInputFixtureState = {
  type: 'select';
  options:
    | readonly string[]
    | readonly { group: string; options: readonly string[] }[];
  defaultValue: string;
  currentValue: string;
};

export type NumberInputFixtureState = {
  type: 'number';
  min?: number;
  max?: number;
  defaultValue: number;
  currentValue: number;
};

// Dates use the ISO format (YYYY-MM-DD)
export type DateInputFixtureState = {
  type: 'date';
  min?: string;
  max?: string;
  defaultValue: string;
  currentValue: string;
};

export type InputFixtureState =
  | StandardInputFixtureState
  | SelectInputFixtureState
  | NumberInputFixtureState
  | DateInputFixtureState;

export type InputsFixtureState = Record<string, InputFixtureState>;
