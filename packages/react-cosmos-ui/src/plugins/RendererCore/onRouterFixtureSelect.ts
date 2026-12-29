import type { FixtureId } from 'react-cosmos-core';
import type { RendererCoreContext } from './shared/index.js';
import { postSelectFixtureRequest } from './shared/postRequest.js';

export function onRouterFixtureSelect(
  context: RendererCoreContext,
  fixtureId: FixtureId
) {
  context.setState(
    prevState => ({
      ...prevState,
      fixtureState: {},
      declaredParams: {},
    }),
    () => {
      const { connectedRendererIds, globalFixtureState } = context.getState();
      connectedRendererIds.forEach(rendererId => {
        postSelectFixtureRequest(
          context,
          rendererId,
          fixtureId,
          globalFixtureState
        );
      });
    }
  );
}
