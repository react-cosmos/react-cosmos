import React from 'react';
import type {
  FixtureParamsState,
  FixtureParamValues,
  ReactFixture,
} from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
import { FixtureParamsSync } from '../fixtureParams/FixtureParamsSync.js';
import { ParamsFixture } from '../fixtureParams/ParamsFixture.js';
import { createFixtureNode } from './createFixtureNode.js';

type Props = {
  fixture: ReactFixture;
  fixtureProps?: Record<string, unknown>;
  fixtureParams: FixtureParamValues;
};
export function ServerFixture({ fixture, fixtureProps, fixtureParams }: Props) {
  // Params are only known after the fixture runs, so the client receives them as
  // a promise. It's created inside the decorators because a decorator can hide
  // the fixture, which then never runs.
  let declareParams!: (params: FixtureParamsState) => void;
  const declaredParams = new Promise<FixtureParamsState>(resolve => {
    declareParams = resolve;
  });

  const acceptsParams =
    typeof fixture === 'function' && !isClientReference(fixture);
  if (!acceptsParams) declareParams({});

  return (
    <FixtureParamsSync declaredParams={declaredParams}>
      <FixtureCapture decoratorId="root">
        {acceptsParams ? (
          <ParamsFixture
            Component={fixture}
            fixtureProps={fixtureProps}
            fixtureParams={fixtureParams}
            declareParams={declareParams}
          />
        ) : (
          createFixtureNode(fixture, fixtureProps)
        )}
      </FixtureCapture>
    </FixtureParamsSync>
  );
}

// Functions can't be passed from the server to Client fixtures, which can use
// fixture inputs instead of params
function isClientReference(fixture: {}) {
  return (
    '$$typeof' in fixture &&
    fixture.$$typeof === Symbol.for('react.client.reference')
  );
}
