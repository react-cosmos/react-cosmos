import React from 'react';
import type {
  ServerInputsFixtureState,
  ServerInputValues,
} from 'react-cosmos-core';
import {
  getServerInputValue,
  mapValues,
  resolveServerInput,
  setServerInputValue,
} from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { DeclaredInputsContext } from './DeclaredInputsContext.js';

// Allows client components to read and change the inputs declared by a server
// fixture
export function useServerInputs<
  T extends ServerInputValues = ServerInputValues,
>(): [inputs: T, updateInputs: (changes: Partial<T>) => void] {
  const [state, setState] = useFixtureState<
    ServerInputsFixtureState | undefined
  >('serverInputs');
  // The declared inputs are ready once the fixture function returns, so this
  // doesn't delay the components rendered by the fixture
  const promise = React.useContext(DeclaredInputsContext);
  const declaredInputs = promise && React.use(promise);

  const inputs = React.useMemo(
    () => mapValues(state ?? declaredInputs ?? {}, getServerInputValue) as T,
    [declaredInputs, state]
  );

  const updateInputs = React.useCallback(
    (changes: Partial<T>) => {
      const values = Object.fromEntries(
        Object.entries(changes).filter(([name, value]) => {
          const input = declaredInputs?.[name];
          if (input && resolveServerInput(input, value) === value) return true;
          console.warn(
            `[Cosmos] Server input "${name}" isn't declared or doesn't accept the value ${JSON.stringify(value)}.`
          );
          return false;
        })
      );
      // There's no state when the server can't render other values
      setState(
        prev =>
          prev &&
          mapValues(prev, (input, name) =>
            name in values ? setServerInputValue(input, values[name]) : input
          )
      );
    },
    [declaredInputs, setState]
  );

  return [inputs, updateInputs];
}
