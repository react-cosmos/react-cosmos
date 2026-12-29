'use client';
import React from 'react';
import type { FixtureParamsState } from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';

// Unlike other fixture state, params only have an effect once the server renders
// the fixture again. This lives outside the decorators to keep working when the
// fixture fails.
export function FixtureParamsRequester() {
  const { setFixtureParams } = React.useContext(RendererContext);
  const [params] = useFixtureState<FixtureParamsState>('params');

  React.useEffect(() => {
    if (params) setFixtureParams?.(params);
  }, [params, setFixtureParams]);

  return null;
}
