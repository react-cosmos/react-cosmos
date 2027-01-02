import type { ReactNode } from 'react';
import React from 'react';
import type { ServerInputValues } from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
import { AfterMount } from './AfterMount.js';
import type { ServerFixtureProps } from './createFixtureInputsApi.js';
import { createFixtureInputsApi } from './createFixtureInputsApi.js';
import { ServerInputsStateSync } from './ServerInputsStateSync.js';

type Props = {
  fixture: (props: ServerFixtureProps) => ReactNode;
  // Missing when input values can't be changed
  inputValues?: ServerInputValues;
};

// Calls the fixture instead of rendering it as an element, because its inputs
// are only known once it's done.
export function FixtureWithInputs({ fixture, inputValues }: Props) {
  const { inputs, finish } = createFixtureInputsApi(inputValues ?? {});
  const withInputs = (children: ReactNode) => (
    <ServerInputsStateSync
      renderedInputs={finish()}
      editable={inputValues !== undefined}
    >
      {children}
    </ServerInputsStateSync>
  );
  // This isn't an async component because fixtures can call React.use, which
  // also throws. That's why only the errors of async fixtures are handled.
  const output = fixture({ inputs });
  return Promise.resolve(output).then(
    node =>
      withInputs(
        // Async fixtures often pass entire query results as props, which are too
        // large to copy to fixture state
        output instanceof Promise ? (
          node
        ) : (
          <FixtureCapture decoratorId="root">{node}</FixtureCapture>
        )
      ),
    // The failure can be caused by an input value, which has to be in the panel
    // to be able to change it
    error =>
      withInputs(
        <AfterMount>
          <FixtureError error={error} />
        </AfterMount>
      )
  );
}

function FixtureError({ error }: { error: unknown }): ReactNode {
  throw error;
}
