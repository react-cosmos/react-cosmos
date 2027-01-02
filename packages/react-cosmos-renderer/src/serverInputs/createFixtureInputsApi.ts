import type {
  InputFixtureState,
  InputsFixtureState,
  ServerInputValue,
  ServerInputValues,
} from 'react-cosmos-core';
import { createValue, getServerInputValue } from 'react-cosmos-core';
import type { UseSelectArgs } from '../fixture/useFixtureSelect/shared.js';
import { getDefaultSelectValue } from '../fixture/useFixtureSelect/shared.js';
import { setServerInputValue } from './serverInputsState.js';

type StandardArgs<T> = { defaultValue: T };

type FixtureInputsApi = {
  string(name: string, args: StandardArgs<string>): string;
  number(name: string, args: StandardArgs<number>): number;
  boolean(name: string, args: StandardArgs<boolean>): boolean;
  select<Option extends string>(
    name: string,
    args: UseSelectArgs<Option>
  ): Option;
};

export type ServerFixtureProps = { inputs: FixtureInputsApi };

export function createFixtureInputsApi(values: ServerInputValues) {
  const declaredInputState: InputsFixtureState = {};
  let finished = false;

  function declareInput(name: string, input: InputFixtureState) {
    if (finished)
      throw new Error(
        `Fixture input "${name}" was declared too late. Declare inputs in the fixture function and pass their values down as props.`
      );
    declaredInputState[name] = setServerInputValue(input, values[name]);
    return getServerInputValue(declaredInputState[name]);
  }

  function declareStandard<T extends ServerInputValue>(
    name: string,
    args: StandardArgs<T>
  ) {
    const defaultValue = createValue(args.defaultValue);
    return declareInput(name, {
      type: 'standard',
      defaultValue,
      currentValue: defaultValue,
    }) as T;
  }

  const inputs: FixtureInputsApi = {
    string: declareStandard,
    number: declareStandard,
    boolean: declareStandard,
    select: <Option extends string>(
      name: string,
      args: UseSelectArgs<Option>
    ) => {
      const defaultValue = getDefaultSelectValue(args);
      if (defaultValue === undefined)
        throw new Error(`No options provided to fixture input "${name}"`);
      return declareInput(name, {
        type: 'select',
        options: args.options,
        defaultValue,
        currentValue: defaultValue,
      }) as Option;
    },
  };

  function finish() {
    finished = true;
    return declaredInputState;
  }

  return { inputs, finish };
}
