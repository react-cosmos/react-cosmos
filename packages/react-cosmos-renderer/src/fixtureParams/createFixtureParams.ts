import type {
  FixtureParamsState,
  FixtureParamState,
  FixtureParamValue,
  FixtureParamValues,
} from 'react-cosmos-core';
import { createValue, resolveFixtureParam } from 'react-cosmos-core';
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
  let reported = false;

  function declare<T extends FixtureParamValue>(
    name: string,
    param: FixtureParamState
  ) {
    if (reported)
      throw new Error(
        `Fixture param "${name}" was declared too late. Declare params in the fixture function and pass their values down as props.`
      );
    declared[name] = param;
    return resolveFixtureParam(param, values[name]) as T;
  }

  function declareRange<T extends string | number>(
    type: 'number' | 'date',
    name: string,
    args: RangeArgs<T>
  ) {
    const param = { type, ...args, currentValue: args.defaultValue };
    return declare<T>(name, param as unknown as FixtureParamState);
  }

  function declareStandard<T extends string | boolean>(
    name: string,
    { defaultValue, shared }: StandardArgs<T>
  ) {
    const value = createValue(defaultValue);
    return declare<T>(name, {
      type: 'standard',
      defaultValue: value,
      currentValue: value,
      ...(shared && { shared }),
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
        options: args.options,
        defaultValue,
        currentValue: defaultValue,
        ...(args.shared && { shared: true }),
      });
    },
    string: declareStandard,
    boolean: declareStandard,
    number: (name, args) => declareRange('number', name, args),
    date: (name, args) => declareRange('date', name, args),
  };

  let resolveDeclared: (params: FixtureParamsState) => void;
  return {
    params,
    declared: new Promise<FixtureParamsState>(res => (resolveDeclared = res)),
    report() {
      reported = true;
      resolveDeclared(declared);
    },
  };
}

export type FixtureParamsCollector = ReturnType<typeof createFixtureParams>;
