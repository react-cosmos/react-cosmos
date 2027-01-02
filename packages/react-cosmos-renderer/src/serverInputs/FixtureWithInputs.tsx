import type { ReactNode } from 'react';
import React from 'react';
import type { ServerInputValues } from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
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
  // This isn't an async component because fixtures can call React.use
  const output = fixture({ inputs });
  return Promise.resolve(output).then(node => {
    const declaredInputState = finish();
    return (
      <>
        {inputValues && (
          <ServerInputsStateSync renderedInputs={declaredInputState} />
        )}
        {/* Async fixtures often pass entire query results as props, which are
            too large to copy to fixture state */}
        {output instanceof Promise ? (
          node
        ) : (
          <FixtureCapture decoratorId="root">{node}</FixtureCapture>
        )}
      </>
    );
  });
}
