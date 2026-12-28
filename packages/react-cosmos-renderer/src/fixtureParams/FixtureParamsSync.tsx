'use client';
import React from 'react';
import type { FixtureId, FixtureParamsState } from 'react-cosmos-core';
import { RendererContext } from '../rendererConnect/RendererContext.js';

type Props = {
  fixtureId: FixtureId;
  declared: Promise<FixtureParamsState>;
};
export function FixtureParamsSync({ fixtureId, declared }: Props) {
  const fixtureParams = React.use(declared);
  const { rendererId, rendererConnect } = React.useContext(RendererContext);

  React.useEffect(() => {
    rendererConnect.postMessage({
      type: 'fixtureParamsChange',
      payload: { rendererId, fixtureId, fixtureParams },
    });
  }, [fixtureId, fixtureParams, rendererConnect, rendererId]);

  return null;
}
