import type { FixtureId } from 'react-cosmos-core';
import type { RendererCoreContext } from './shared/index.js';
import { postSelectFixtureRequest } from './shared/postRequest.js';
import {
  getInitialFixtureState,
  saveSharedInputs,
} from './shared/sharedInputs.js';

export function onRouterFixtureSelect(
  context: RendererCoreContext,
  fixtureId: FixtureId
) {
  context.setState(
    prevState => ({ ...saveSharedInputs(prevState), fixtureState: {} }),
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
