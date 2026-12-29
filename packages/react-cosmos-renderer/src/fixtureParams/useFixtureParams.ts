import React from 'react';
import type { FixtureParamsState, FixtureParamValues } from 'react-cosmos-core';
import {
  getFixtureParamValue,
  mapValues,
  resolveFixtureParam,
  setFixtureParamValue,
} from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { DeclaredParamsContext } from './DeclaredParamsContext.js';

// Allows client components to read and change the params declared by a server
// fixture
export function useFixtureParams<
  T extends FixtureParamValues = FixtureParamValues,
>(): [params: T, updateParams: (changes: Partial<T>) => void] {
  const [state, setState] = useFixtureState<FixtureParamsState | undefined>(
    'params'
  );
  // The declared params are ready once the fixture function returns, so this
  // doesn't delay the components rendered by the fixture
  const promise = React.useContext(DeclaredParamsContext);
  const declaredParams = promise && React.use(promise);

  const params = React.useMemo(
    () => mapValues(state ?? declaredParams ?? {}, getFixtureParamValue) as T,
    [declaredParams, state]
  );

  const updateParams = React.useCallback(
    (changes: Partial<T>) => {
      const values = Object.fromEntries(
        Object.entries(changes).filter(([name, value]) => {
          const param = declaredParams?.[name];
          if (param && resolveFixtureParam(param, value) === value) return true;
          console.warn(
            `[Cosmos] Fixture param "${name}" isn't declared or doesn't accept the value ${JSON.stringify(value)}.`
          );
          return false;
        })
      );
      // There's no state when the server can't render other values
      setState(
        prev =>
          prev &&
          mapValues(prev, (param, name) =>
            name in values ? setFixtureParamValue(param, values[name]) : param
          )
      );
    },
    [declaredParams, setState]
  );

  return [params, updateParams];
}
