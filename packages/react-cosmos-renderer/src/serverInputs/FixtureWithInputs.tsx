import type { ReactNode } from 'react';
import React from 'react';
import type { ServerInputValues } from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
import { createFixtureInputs } from './createFixtureInputs.js';
import { ServerInputsSync } from './ServerInputsSync.js';

type Props = {
  fixture: (props: {}) => ReactNode;
  fixtureProps?: Record<string, unknown>;
  // Missing when input values can't be changed
  inputValues?: ServerInputValues;
};

// Calls the fixture instead of rendering it as an element, because its inputs
// are only known once it's done.
export function FixtureWithInputs({
  fixture,
  fixtureProps,
  inputValues,
}: Props) {
  const { inputs, finish } = createFixtureInputs(inputValues ?? {});
  // This isn't an async component because fixtures can call React.use
  const output = fixture({ ...fixtureProps, inputs });
  return Promise.resolve(output).then(node => {
    const declaredInputs = finish();
    return (
      <>
        {inputValues && <ServerInputsSync declaredInputs={declaredInputs} />}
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
