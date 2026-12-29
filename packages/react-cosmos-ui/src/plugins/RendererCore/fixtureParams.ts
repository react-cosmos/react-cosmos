import type { FixtureParamValues } from 'react-cosmos-core';
import {
  applyFixtureParamValues,
  getDefaultFixtureParamValue,
  resolveFixtureParam,
} from 'react-cosmos-core';
import type { RouterSpec } from '../Router/spec.js';
import type { RendererCoreContext } from './shared/index.js';

// The fixture declares params and the router stores their values in the URL
export function getDeclaredParams(context: RendererCoreContext) {
  return applyFixtureParamValues(
    context.getState().declaredParams,
    getFixtureParams(context)
  );
}

export function getFixtureParams({ getMethodsOf }: RendererCoreContext) {
  return getMethodsOf<RouterSpec>('router').getFixtureParams();
}

export function setFixtureParams(
  context: RendererCoreContext,
  changes: FixtureParamValues
) {
  const { declaredParams } = context.getState();
  context.getMethodsOf<RouterSpec>('router').setFixtureParams(prevValues => {
    const values = { ...prevValues };
    Object.entries(changes).forEach(([name, value]) => {
      const param = declaredParams[name];
      // Ignore values that don't fit the declared params
      if (!param || resolveFixtureParam(param, value) !== value) return;
      if (value === getDefaultFixtureParamValue(param)) delete values[name];
      else values[name] = value;
    });
    return values;
  });
}

// Remember the values of shared params for when another fixture is selected
export function shareFixtureParams(context: RendererCoreContext) {
  const { declaredParams } = context.getState();
  const names = Object.keys(declaredParams).filter(
    name => declaredParams[name].shared
  );
  if (names.length > 0)
    context.getMethodsOf<RouterSpec>('router').shareFixtureParams(names);
}
