import { getFixtureParamValues, shareFixtureParams } from './fixtureParams.js';
import type { RendererCoreContext } from './shared/index.js';
import { postSetFixtureParamsRequest } from './shared/postRequest.js';
import { getSelectedFixtureId } from './shared/router.js';

export function onRouterFixtureParamsChange(context: RendererCoreContext) {
  const fixtureId = getSelectedFixtureId(context);
  if (!fixtureId) return;

  shareFixtureParams(context);

  const values = getFixtureParamValues(context);
  context.getState().connectedRendererIds.forEach(rendererId => {
    postSetFixtureParamsRequest(context, rendererId, fixtureId, values);
  });
}
