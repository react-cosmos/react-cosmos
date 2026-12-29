import type { FixtureId } from 'react-cosmos-core';
import { getFixtureParams, shareFixtureParams } from './fixtureParams.js';
import type { RendererCoreContext } from './shared/index.js';
import {
  postSelectFixtureRequest,
  postSetFixtureParamsRequest,
} from './shared/postRequest.js';

export function onRouterFixtureReselect(
  context: RendererCoreContext,
  fixtureId: FixtureId
) {
  shareFixtureParams(context);

  const values = getFixtureParams(context);
  const { connectedRendererIds, globalFixtureState } = context.getState();
  connectedRendererIds.forEach(rendererId => {
    postSelectFixtureRequest(
      context,
      rendererId,
      fixtureId,
      globalFixtureState
    );
    // Locked renderers ignore the request above
    postSetFixtureParamsRequest(context, rendererId, fixtureId, values);
  });
}
