import type {
  ServerInputsFixtureState,
  ServerInputFixtureState,
  ServerInputValue,
  ServerInputValues,
} from 'react-cosmos-core';
import {
  createValue,
  getServerInputValue,
  setServerInputValue,
} from 'react-cosmos-core';
import type { UseSelectArgs } from '../fixture/useFixtureSelect/shared.js';
import { getDefaultSelectValue } from '../fixture/useFixtureSelect/shared.js';

type SharedArgs = {
  // Carry the value over to other fixtures that declare the same input
  shared?: boolean;
};

type StandardArgs<T> = SharedArgs & { defaultValue: T };

type RangeArgs<T> = StandardArgs<T> & { min?: T; max?: T };

export type FixtureInputs = {
  select<Option extends string>(
    name: string,
    args: UseSelectArgs<Option> & SharedArgs
  ): Option;
  string(name: string, args: StandardArgs<string>): string;
  boolean(name: string, args: StandardArgs<boolean>): boolean;
  number(name: string, args: RangeArgs<number>): number;
  // ISO date (YYYY-MM-DD)
  date(name: string, args: RangeArgs<string>): string;
};

export function createFixtureInputs(values: ServerInputValues) {
  const declared: ServerInputsFixtureState = {};
  let finished = false;

  function declare<T extends ServerInputValue>(
    name: string,
    input: ServerInputFixtureState
  ) {
    if (finished)
      throw new Error(
        `Fixture input "${name}" was declared too late. Declare inputs in the fixture function and pass their values down as props.`
      );
    declared[name] = setServerInputValue(input, values[name]);
    return getServerInputValue(declared[name]) as T;
  }

  function declareStandard<T extends string | boolean>(
    name: string,
    args: StandardArgs<T>
  ) {
    const value = createValue(args.defaultValue);
    return declare<T>(name, {
      type: 'standard',
      ...args,
      defaultValue: value,
      currentValue: value,
    });
  }

  const inputs: FixtureInputs = {
    select: <Option extends string>(
      name: string,
      args: UseSelectArgs<Option> & SharedArgs
    ) => {
      const defaultValue = getDefaultSelectValue(args);
      return declare<Option>(name, {
        type: 'select',
        ...args,
        defaultValue,
        currentValue: defaultValue,
      });
    },
    string: declareStandard,
    boolean: declareStandard,
    number: (name, args) =>
      declare(name, {
        type: 'number',
        ...args,
        currentValue: args.defaultValue,
      }),
    date: (name, args) =>
      declare(name, { type: 'date', ...args, currentValue: args.defaultValue }),
  };

  return {
    inputs,
    finish() {
      finished = true;
      return declared;
    },
  };
}
