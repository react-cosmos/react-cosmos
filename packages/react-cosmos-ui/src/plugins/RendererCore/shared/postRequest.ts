import type {
  FixtureId,
  FixtureParamValues,
  FixtureState,
  RendererId,
  RendererRequest,
} from 'react-cosmos-core';
import { getFixtureParamValues } from '../fixtureParams.js';
import type { RendererCoreContext } from './index.js';

export function postReloadRendererRequest(
  context: RendererCoreContext,
  rendererId: RendererId
) {
  postRendererRequest(context, {
    type: 'reloadRenderer',
    payload: {
      rendererId,
    },
  });
}

export function postSelectFixtureRequest(
  context: RendererCoreContext,
  rendererId: RendererId,
  fixtureId: FixtureId,
  fixtureState: FixtureState
) {
  const fixtureParamValues = getFixtureParamValues(context);
  postRendererRequest(context, {
    type: 'selectFixture',
    payload: {
      rendererId,
      fixtureId,
      fixtureState,
      ...(Object.keys(fixtureParamValues).length > 0 && {
        fixtureParams: fixtureParamValues,
      }),
    },
  });
}

export function postUnselectFixtureRequest(
  context: RendererCoreContext,
  rendererId: RendererId
) {
  postRendererRequest(context, {
    type: 'unselectFixture',
    payload: {
      rendererId,
    },
  });
}

export function postSetFixtureStateRequest(
  context: RendererCoreContext,
  rendererId: RendererId,
  fixtureId: FixtureId,
  fixtureState: FixtureState
) {
  postRendererRequest(context, {
    type: 'setFixtureState',
    payload: {
      rendererId,
      fixtureId,
      fixtureState,
    },
  });
}

export function postSetFixtureParamsRequest(
  context: RendererCoreContext,
  rendererId: RendererId,
  fixtureId: FixtureId,
  fixtureParams: FixtureParamValues
) {
  postRendererRequest(context, {
    type: 'setFixtureParams',
    payload: { rendererId, fixtureId, fixtureParams },
  });
}

function postRendererRequest(
  { emit }: RendererCoreContext,
  msg: RendererRequest
) {
  emit('request', msg);
}
