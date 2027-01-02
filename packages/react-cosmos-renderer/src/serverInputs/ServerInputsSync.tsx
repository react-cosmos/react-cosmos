'use client';
import { useContext, useEffect, useState } from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';
import { isEqual, mapValues, resetInput } from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';
import { mergeServerInputs } from './serverInputsState.js';

type Props = {
  // Inputs from the last server render, with the values it used
  declaredInputState: InputsFixtureState;
};

// Adds the inputs declared by the fixture to fixture state, which is how they
// get to the Cosmos UI. Fixture state can be ahead of the server:
// - Values changed during a request are kept when the server responds.
// - The UI can send fixture state from before an input was declared. The
//   missing input is added again.
// - Selecting the fixture again resets it right away, while the old server
//   output is still rendered. Its values are ignored until the server responds.
export function ServerInputsSync({ declaredInputState }: Props) {
  const { selectedFixture } = useContext(RendererContext);
  const [inputs, setInputs] = useFixtureState<InputsFixtureState | undefined>(
    'serverInputs'
  );

  // The render key is 0 until a fixture is selected again
  const [outdatedInputState] = useState(
    selectedFixture?.renderKey ? declaredInputState : null
  );

  useEffect(() => {
    const newInputs =
      declaredInputState === outdatedInputState
        ? mapValues(declaredInputState, resetInput)
        : declaredInputState;
    setInputs((prevInputs = {}) => {
      const nextInputs = mergeServerInputs(newInputs, prevInputs);
      return isEqual(nextInputs, prevInputs) ? prevInputs : nextInputs;
    });
  }, [declaredInputState, inputs, outdatedInputState, setInputs]);

  return null;
}
