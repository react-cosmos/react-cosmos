import type { FixtureLoadedResponse } from 'react-cosmos-core';
import type { RendererCoreContext } from '../shared/index.js';
import { postSetFixtureStateRequest } from '../shared/postRequest.js';
import { getSelectedFixtureId } from '../shared/router.js';

// Secondary renderers can load a fixture after its state was changed, like a
// full screen window or a remote renderer that opens or reloads later
export function receiveFixtureLoadedResponse(
  context: RendererCoreContext,
  { payload }: FixtureLoadedResponse
) {
  const { rendererId } = payload;
  const { primaryRendererId, fixtureState } = context.getState();
  const fixtureId = getSelectedFixtureId(context);

  if (
    primaryRendererId &&
    rendererId !== primaryRendererId &&
    fixtureId &&
    Object.keys(fixtureState).length > 0
  ) {
    postSetFixtureStateRequest(context, rendererId, fixtureId, fixtureState);
  }
}
