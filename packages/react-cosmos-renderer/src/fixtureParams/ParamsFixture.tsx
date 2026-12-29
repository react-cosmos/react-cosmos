import type React from 'react';
import type { FixtureParamsState, FixtureParamValues } from 'react-cosmos-core';
import { createFixtureParams } from './createFixtureParams.js';

type Props = {
  Component: React.ComponentType;
  fixtureProps?: Record<string, unknown>;
  fixtureParams: FixtureParamValues;
  declareParams: (params: FixtureParamsState) => void;
};

// The fixture function is called directly, instead of being rendered as an
// element, to know when it's done declaring params.
export function ParamsFixture({
  Component,
  fixtureProps,
  fixtureParams,
  declareParams,
}: Props) {
  const fixture = Component as (props: {}) => React.ReactNode;
  // React calls the fixture again after it suspends, which declares params again
  const { params, finish } = createFixtureParams(fixtureParams);
  const onFinish = () => declareParams(finish());
  try {
    const node = fixture({ ...fixtureProps, params });
    // Params are also declared when the fixture fails. The failure can be caused
    // by a param value, which the user has to be able to change.
    Promise.resolve(node).then(onFinish, onFinish);
    return node;
  } catch (err) {
    onFinish();
    throw err;
  }
}
