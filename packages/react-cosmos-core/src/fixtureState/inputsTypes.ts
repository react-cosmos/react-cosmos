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

export type InputFixtureState =
  | StandardInputFixtureState
  | SelectInputFixtureState;

export type InputsFixtureState = Record<string, InputFixtureState>;
