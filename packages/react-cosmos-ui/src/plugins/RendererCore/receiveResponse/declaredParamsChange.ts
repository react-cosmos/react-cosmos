import type { DeclaredParamsChangeResponse } from 'react-cosmos-core';
import { isEqual } from 'react-cosmos-core';
import { shareFixtureParams } from '../fixtureParams.js';
import type { RendererCoreContext } from '../shared/index.js';
import { getSelectedFixtureId } from '../shared/router.js';

export function receiveDeclaredParamsChangeResponse(
  context: RendererCoreContext,
  { payload }: DeclaredParamsChangeResponse
) {
  const { rendererId, fixtureId, declaredParams } = payload;

  // Discard updates from secondary renderers and previously selected fixtures
  if (rendererId !== context.getState().primaryRendererId) return;
  if (!isEqual(fixtureId, getSelectedFixtureId(context))) return;

  context.setState(
    prevState => ({ ...prevState, declaredParams }),
    // Values loaded from the URL are only known to be shared at this point
    () => shareFixtureParams(context)
  );
}
