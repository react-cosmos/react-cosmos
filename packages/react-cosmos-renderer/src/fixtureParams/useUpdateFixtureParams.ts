import React from 'react';
import type { FixtureParamValues } from 'react-cosmos-core';
import { RendererContext } from '../rendererConnect/RendererContext.js';

// Allows client components to change the params declared by a server fixture
export function useUpdateFixtureParams() {
  const { rendererId, rendererConnect, selectedFixture } =
    React.useContext(RendererContext);
  const fixtureId = selectedFixture?.fixtureId;

  return React.useCallback(
    (fixtureParams: FixtureParamValues) => {
      if (fixtureId)
        rendererConnect.postMessage({
          type: 'updateFixtureParams',
          payload: { rendererId, fixtureId, fixtureParams },
        });
    },
    [fixtureId, rendererConnect, rendererId]
  );
}
