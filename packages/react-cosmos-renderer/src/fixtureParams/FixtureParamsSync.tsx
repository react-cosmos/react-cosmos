'use client';
import React from 'react';
import type { FixtureId, FixtureParamsState } from 'react-cosmos-core';
import { RendererContext } from '../rendererConnect/RendererContext.js';

type Props = {
  fixtureId: FixtureId;
  declared: Promise<FixtureParamsState>;
};
export function FixtureParamsSync({ fixtureId, declared }: Props) {
  const declaredParams = React.use(declared);
  const { rendererId, rendererConnect, setFixtureParams } =
    React.useContext(RendererContext);
  const editable = setFixtureParams !== undefined;

  React.useEffect(() => {
    if (editable) {
      rendererConnect.postMessage({
        type: 'declaredParamsChange',
        payload: { rendererId, fixtureId, declaredParams },
      });
      return;
    }

    const paramNames = Object.keys(declaredParams);
    if (paramNames.length > 0 && process.env.NODE_ENV === 'development')
      // Without this the Params panel would be missing for no apparent reason
      console.warn(
        `[Cosmos] Fixture params (${paramNames.join(', ')}) always have their default value. ` +
          `To change them in the Cosmos UI, set readSearchParams: true in nextCosmosPage. You can ignore this if you use a static export.`
      );
  }, [declaredParams, editable, fixtureId, rendererConnect, rendererId]);

  return null;
}
