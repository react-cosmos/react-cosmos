'use client';
import { useCallback, useContext, useMemo } from 'react';
import type { InputsFixtureState, ServerInputValues } from 'react-cosmos-core';
import { getServerInputValue, isEqual, mapValues } from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { ServerInputsContext } from './ServerInputsContext.js';
import { mergeServerInputs, setServerInputValue } from './serverInputsState.js';

// Allows client components to read and change the inputs declared by a server
// fixture
export function useServerInputs<
  T extends ServerInputValues = ServerInputValues,
>(): [inputs: T, updateInputs: (changes: Partial<T>) => void] {
  const { incomingInputs, editable } = useContext(ServerInputsContext);
  const [inputState, setInputState] = useFixtureState<
    InputsFixtureState | undefined
  >('serverInputs');

  // Fixture state only has the incoming inputs after an effect
  const inputs = useMemo(
    () =>
      mapValues(
        mergeServerInputs(incomingInputs, inputState ?? {}),
        getServerInputValue
      ) as T,
    [incomingInputs, inputState]
  );

  const updateInputs = useCallback(
    (changes: Partial<T>) => {
      const values = Object.fromEntries(
        Object.entries(changes).filter(([name, value]) => {
          const input = incomingInputs[name];
          if (
            input &&
            isEqual(
              getServerInputValue(setServerInputValue(input, value)),
              value
            )
          )
            return true;
          console.warn(
            `[Cosmos] Server input "${name}" isn't declared or doesn't accept the value ${JSON.stringify(value)}.`
          );
          return false;
        })
      );
      if (!editable) return;
      setInputState((prevInputs = {}) =>
        mapValues(
          mergeServerInputs(incomingInputs, prevInputs),
          (input, name) =>
            name in values ? setServerInputValue(input, values[name]) : input
        )
      );
    },
    [editable, incomingInputs, setInputState]
  );

  return [inputs, updateInputs];
}
