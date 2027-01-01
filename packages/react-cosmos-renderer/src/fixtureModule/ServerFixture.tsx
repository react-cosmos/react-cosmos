import React from 'react';
import type {
  ServerInputsFixtureState,
  ServerInputValues,
  ReactFixture,
} from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
import { FixtureWithInputs } from '../serverInputs/FixtureWithInputs.js';
import { ServerInputsSync } from '../serverInputs/ServerInputsSync.js';
import { createFixtureNode } from './createFixtureNode.js';

type Props = {
  fixture: ReactFixture;
  fixtureProps?: Record<string, unknown>;
  inputValues: ServerInputValues;
};
// Renders fixtures loaded on the server, including those with the 'use client'
// directive. The counterpart of ClientFixture.
export function ServerFixture({ fixture, fixtureProps, inputValues }: Props) {
  // Inputs are only known after the fixture runs, so the client receives them as
  // a promise. It's created inside the decorators because a decorator can hide
  // the fixture, which then never runs.
  let declareInputs!: (inputs: ServerInputsFixtureState) => void;
  const declaredInputs = new Promise<ServerInputsFixtureState>(resolve => {
    declareInputs = resolve;
  });

  const acceptsInputs =
    typeof fixture === 'function' && !isClientReference(fixture);
  if (!acceptsInputs) declareInputs({});

  return (
    <ServerInputsSync declaredInputs={declaredInputs}>
      <FixtureCapture decoratorId="root">
        {acceptsInputs ? (
          <FixtureWithInputs
            Component={fixture}
            fixtureProps={fixtureProps}
            inputValues={inputValues}
            declareInputs={declareInputs}
          />
        ) : (
          createFixtureNode(fixture, fixtureProps)
        )}
      </FixtureCapture>
    </ServerInputsSync>
  );
}

// Functions can't be passed from the server to Client fixtures, which can use
// the client input hooks instead
function isClientReference(fixture: {}) {
  return (
    '$$typeof' in fixture &&
    fixture.$$typeof === Symbol.for('react.client.reference')
  );
}
