import type { UpdateFixtureParamsResponse } from 'react-cosmos-core';
import { isEqual } from 'react-cosmos-core';
import { setFixtureParams } from '../fixtureParams.js';
import type { RendererCoreContext } from '../shared/index.js';
import { getSelectedFixtureId } from '../shared/router.js';

// Unlike fixture state, updates are also accepted from secondary renderers
// because they're always the result of a user action
export function receiveUpdateFixtureParamsResponse(
  context: RendererCoreContext,
  { payload }: UpdateFixtureParamsResponse
) {
  if (!isEqual(payload.fixtureId, getSelectedFixtureId(context))) return;

  setFixtureParams(context, payload.fixtureParams);
}
