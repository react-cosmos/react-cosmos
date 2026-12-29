import type { FixtureId, FixtureParamsState } from 'react-cosmos-core';
import { mapValues, setFixtureParamValue } from 'react-cosmos-core';
import { setFixtureState } from './setFixtureState.js';
import type { RendererCoreContext } from './shared/index.js';
import { postSelectFixtureRequest } from './shared/postRequest.js';
import {
  getInitialFixtureState,
  saveSharedParams,
} from './shared/sharedParams.js';

export function onRouterFixtureReselect(
  context: RendererCoreContext,
  fixtureId: FixtureId
) {
  context.setState(saveSharedParams, () => {
    const state = context.getState();
    state.connectedRendererIds.forEach(rendererId => {
      postSelectFixtureRequest(
        context,
        rendererId,
        fixtureId,
        getInitialFixtureState(state)
      );
    });

    // Server fixtures keep their client state when they're selected again
    if (state.fixtureState.params)
      setFixtureState(context, 'params', resetParams);
  });
}

function resetParams(params: unknown) {
  return mapValues(params as FixtureParamsState, param =>
    param.shared ? param : setFixtureParamValue(param, undefined)
  );
}
