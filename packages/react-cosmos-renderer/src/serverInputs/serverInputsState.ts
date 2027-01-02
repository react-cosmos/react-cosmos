import type { InputFixtureState, InputsFixtureState } from 'react-cosmos-core';
import {
  createValue,
  getServerInputValue,
  getServerInputValues,
  mapValues,
  resetInput,
} from 'react-cosmos-core';

// Uses the default value when the new one doesn't fit the input. Values can come
// from a URL edited by hand or from before the fixture was edited.
export function setServerInputValue(
  input: InputFixtureState,
  value: unknown
): InputFixtureState {
  if (input.type === 'select') {
    const options = input.options.flatMap(o =>
      typeof o === 'string' ? [o] : o.options
    );
    return options.includes(value as string)
      ? { ...input, currentValue: value as string }
      : resetInput(input);
  }

  const defaultInput = resetInput(input);
  return typeof value === typeof getServerInputValue(defaultInput)
    ? { ...input, currentValue: createValue(value) }
    : defaultInput;
}

// Keeps values changed since the server started rendering. Inputs that have
// their default value follow the fixture when the default changes.
export function mergeServerInputs(
  declaredInputState: InputsFixtureState,
  prevInputs: InputsFixtureState
): InputsFixtureState {
  const prevValues = getServerInputValues(prevInputs);
  return mapValues(declaredInputState, (input, name) =>
    name in prevInputs ? setServerInputValue(input, prevValues[name]) : input
  );
}
