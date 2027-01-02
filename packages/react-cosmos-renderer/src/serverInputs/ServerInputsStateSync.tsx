'use client';
import { useContext, useEffect, useState } from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';
import { isEqual, mapValues, resetInput } from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';
import { mergeServerInputs } from './serverInputsState.js';

type Props = {
  // Inputs from the last server render, with the values it used
  renderedInputs: InputsFixtureState;
};

// Adds the inputs declared by the fixture to fixture state, which is how they
// get to the Cosmos UI. Fixture state can be ahead of the server:
// - Values changed during a request are kept when the server responds.
// - The UI can send fixture state from before an input was declared. The
//   missing input is added again.
// - Selecting the fixture again resets it right away, while the old server
//   output is still rendered. Its values are ignored until the server responds.
export function ServerInputsStateSync({ renderedInputs }: Props) {
  const { selectedFixture } = useContext(RendererContext);
  const [inputs, setInputs] = useFixtureState<InputsFixtureState | undefined>(
    'serverInputs'
  );

  // Reselecting the fixture clears its state and mounts this component again. The
  // inputs still have the old values until the server renders the fixture again.
  const [initialInputs] = useState(renderedInputs);
  const reselected = Boolean(selectedFixture?.renderKey);
  const outdatedByReselect = reselected && renderedInputs === initialInputs;

  useEffect(() => {
    const incomingInputs = outdatedByReselect
      ? mapValues(renderedInputs, resetInput)
      : renderedInputs;
    setInputs((prevInputs = {}) => {
      const mergedInputs = mergeServerInputs(incomingInputs, prevInputs);
      // Returning the same object keeps this effect from running again
      return isEqual(mergedInputs, prevInputs) ? prevInputs : mergedInputs;
    });
  }, [renderedInputs, inputs, outdatedByReselect, setInputs]);

  return null;
}
