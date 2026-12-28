import type { FixtureId } from 'react-cosmos-core';
import { shareFixtureParams } from './fixtureParams.js';
import type { RendererCoreContext } from './shared/index.js';
import { postSelectFixtureRequest } from './shared/postRequest.js';

export function onRouterFixtureReselect(
  context: RendererCoreContext,
  fixtureId: FixtureId
) {
  shareFixtureParams(context);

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
