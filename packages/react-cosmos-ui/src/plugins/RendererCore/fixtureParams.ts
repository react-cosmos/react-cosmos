import type {
  FixtureParamsState,
  FixtureStateUpdater,
} from 'react-cosmos-core';
import {
  applyFixtureParamValues,
  getFixtureParamValue,
  isEqual,
} from 'react-cosmos-core';
import type { RouterSpec } from '../Router/spec.js';
import type { RendererCoreContext } from './shared/index.js';

// The fixture declares params and the router stores their values in the URL
export function getFixtureParams(context: RendererCoreContext) {
  return applyFixtureParamValues(
    context.getState().fixtureParams,
    getFixtureParamValues(context)
  );
}

export function getFixtureParamValues({ getMethodsOf }: RendererCoreContext) {
  return getMethodsOf<RouterSpec>('router').getFixtureParams();
}

export function setFixtureParams(
  context: RendererCoreContext,
  update: FixtureStateUpdater<FixtureParamsState>
) {
  const { fixtureParams } = context.getState();
  const router = context.getMethodsOf<RouterSpec>('router');

  router.setFixtureParams(prevValues => {
    const params = applyFixtureParamValues(fixtureParams, prevValues);
    const values = { ...prevValues };
    Object.entries(update(params)).forEach(([name, param]) => {
      if (isEqual(param, params[name])) return;
      if (isEqual(param.currentValue, param.defaultValue)) delete values[name];
      else values[name] = getFixtureParamValue(param);
    });
    return values;
  });
}

// Remember the values of shared params for when another fixture is selected
export function shareFixtureParams(context: RendererCoreContext) {
  const { fixtureParams } = context.getState();
  const names = Object.keys(fixtureParams).filter(n => fixtureParams[n].shared);
  if (names.length > 0)
    context.getMethodsOf<RouterSpec>('router').shareFixtureParams(names);
}
