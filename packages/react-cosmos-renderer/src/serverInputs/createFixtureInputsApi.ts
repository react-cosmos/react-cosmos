import type {
  InputsFixtureState,
  ServerInputFixtureState,
  ServerInputValue,
  ServerInputValues,
} from 'react-cosmos-core';
import { createValue, getServerInputValue } from 'react-cosmos-core';
import type { UseSelectArgs } from '../fixture/useFixtureSelect/shared.js';
import { getDefaultSelectValue } from '../fixture/useFixtureSelect/shared.js';
import { setServerInputValue } from './serverInputsState.js';

type SharedArgs = {
  // Carry the value over to other fixtures that declare the same input
  shared?: boolean;
};

type StandardArgs<T> = SharedArgs & { defaultValue: T };

type RangeArgs<T> = StandardArgs<T> & { min?: T; max?: T };

type FixtureInputsApi = {
  string(name: string, args: StandardArgs<string>): string;
  number(name: string, args: RangeArgs<number>): number;
  // ISO date (YYYY-MM-DD)
  date(name: string, args: RangeArgs<string>): string;
  boolean(name: string, args: StandardArgs<boolean>): boolean;
  select<Option extends string>(
    name: string,
    args: UseSelectArgs<Option> & SharedArgs
  ): Option;
};

export type ServerFixtureProps = { inputs: FixtureInputsApi };

export function createFixtureInputsApi(values: ServerInputValues) {
  const inputState: InputsFixtureState = {};
  let finished = false;

  function declareInput(name: string, input: ServerInputFixtureState) {
    if (finished)
      throw new Error(
        `Fixture input "${name}" was declared too late. Declare inputs in the fixture function and pass their values down as props.`
      );
    inputState[name] = setServerInputValue(input, values[name]);
    return getServerInputValue(inputState[name]);
  }

  function declareStandard<T extends ServerInputValue>(
    name: string,
    args: StandardArgs<T>
  ) {
    const defaultValue = createValue(args.defaultValue);
    return declareInput(name, {
      type: 'standard',
      ...args,
      defaultValue,
      currentValue: defaultValue,
    }) as T;
  }

  const inputs: FixtureInputsApi = {
    string: declareStandard,
    number: (name, args) =>
      declareInput(name, {
        type: 'number',
        ...args,
        currentValue: args.defaultValue,
      }) as number,
    date: (name, args) =>
      declareInput(name, {
        type: 'date',
        ...args,
        currentValue: args.defaultValue,
      }) as string,
    boolean: declareStandard,
    select: <Option extends string>(
      name: string,
      args: UseSelectArgs<Option> & SharedArgs
    ) => {
      const defaultValue = getDefaultSelectValue(args);
      if (defaultValue === undefined)
        throw new Error(`No options provided to fixture input "${name}"`);
      return declareInput(name, {
        type: 'select',
        ...args,
        defaultValue,
        currentValue: defaultValue,
      }) as Option;
    },
  };

  function finish() {
    finished = true;
    return inputState;
  }

  return { inputs, finish };
}
