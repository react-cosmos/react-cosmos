import type {
  FixtureParamsState,
  FixtureParamState,
  FixtureParamValue,
  FixtureParamValues,
} from 'react-cosmos-core';
import {
  createValue,
  getFixtureParamValue,
  setFixtureParamValue,
} from 'react-cosmos-core';
import type { UseSelectArgs } from '../fixture/useFixtureSelect/shared.js';
import { getDefaultSelectValue } from '../fixture/useFixtureSelect/shared.js';

type SharedArgs = {
  // Carry the value over to other fixtures that declare the same param
  shared?: boolean;
};

type StandardArgs<T> = SharedArgs & { defaultValue: T };

type RangeArgs<T> = StandardArgs<T> & { min?: T; max?: T };

export type FixtureParams = {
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

export function createFixtureParams(values: FixtureParamValues) {
  const declared: FixtureParamsState = {};
  let finished = false;

  function declare<T extends FixtureParamValue>(
    name: string,
    param: FixtureParamState
  ) {
    if (finished)
      throw new Error(
        `Fixture param "${name}" was declared too late. Declare params in the fixture function and pass their values down as props.`
      );
    declared[name] = setFixtureParamValue(param, values[name]);
    return getFixtureParamValue(declared[name]) as T;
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

  const params: FixtureParams = {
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
    params,
    finish() {
      finished = true;
      return declared;
    },
  };
}
