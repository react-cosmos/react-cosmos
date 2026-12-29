import type { FixtureId } from 'react-cosmos-core';
import type { RendererCoreContext } from './shared/index.js';
import { postSelectFixtureRequest } from './shared/postRequest.js';
import {
  getInitialFixtureState,
  saveSharedParams,
} from './shared/sharedParams.js';

export function onRouterFixtureSelect(
  context: RendererCoreContext,
  fixtureId: FixtureId
) {
  context.setState(
    prevState => ({ ...saveSharedParams(prevState), fixtureState: {} }),
    () => {
      const state = context.getState();
      state.connectedRendererIds.forEach(rendererId => {
        postSelectFixtureRequest(
          context,
          rendererId,
          fixtureId,
          getInitialFixtureState(state)
        );
      });
    }
  );
}
