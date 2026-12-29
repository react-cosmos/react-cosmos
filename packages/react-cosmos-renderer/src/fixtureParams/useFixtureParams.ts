import React from 'react';
import type { FixtureParamValues } from 'react-cosmos-core';
import {
  applyFixtureParamValues,
  getFixtureParamValue,
  mapValues,
  resolveFixtureParam,
} from 'react-cosmos-core';
import { RendererContext } from '../rendererConnect/RendererContext.js';
import { FixtureParamsContext } from './FixtureParamsProvider.js';

// Allows client components to read and change the params declared by a server
// fixture
export function useFixtureParams<
  T extends FixtureParamValues = FixtureParamValues,
>(): [params: T, updateParams: (changes: Partial<T>) => void] {
  const { rendererId, rendererConnect } = React.useContext(RendererContext);
  const context = React.useContext(FixtureParamsContext);
  // The declared params are ready once the fixture function returns, so this
  // doesn't delay the components rendered by the fixture
  const declaredParams = context && React.use(context.declared);

  const params = React.useMemo(
    () =>
      mapValues(
        applyFixtureParamValues(
          declaredParams ?? {},
          context?.fixtureParams ?? {}
        ),
        getFixtureParamValue
      ) as T,
    [context?.fixtureParams, declaredParams]
  );

  const fixtureId = context?.fixtureId;
  const updateParams = React.useCallback(
    (changes: Partial<T>) => {
      const fixtureParams = changes as FixtureParamValues;
      Object.entries(fixtureParams).forEach(([name, value]) => {
        const param = declaredParams?.[name];
        if (!param || resolveFixtureParam(param, value) !== value)
          console.warn(
            `[Cosmos] Fixture param "${name}" isn't declared or doesn't accept the value ${JSON.stringify(value)}.`
          );
      });
      if (fixtureId)
        rendererConnect.postMessage({
          type: 'updateFixtureParams',
          payload: { rendererId, fixtureId, fixtureParams },
        });
    },
    [declaredParams, fixtureId, rendererConnect, rendererId]
  );

  return [params, updateParams];
}
