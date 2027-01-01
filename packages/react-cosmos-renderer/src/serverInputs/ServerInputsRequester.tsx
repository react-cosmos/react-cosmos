'use client';
import React from 'react';
import type { ServerInputsFixtureState } from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';

// Unlike other fixture state, server inputs only have an effect once the server renders
// the fixture again. This lives outside the decorators to keep working when the
// fixture fails.
export function ServerInputsRequester() {
  const { requestServerInputs } = React.useContext(RendererContext);
  const [inputs] = useFixtureState<ServerInputsFixtureState>('serverInputs');

  React.useEffect(() => {
    if (inputs) requestServerInputs?.(inputs);
  }, [inputs, requestServerInputs]);

  return null;
}
