'use client';
import { useContext, useEffect, useState } from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';
import { isEqual, mapValues, resetInput } from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';
import { mergeServerInputs } from './serverInputsState.js';

type Props = {
  // Inputs from the last server render, with the values it used
  declaredInputs: InputsFixtureState;
};
export function ServerInputsSync({ declaredInputs }: Props) {
  const { selectedFixture } = useContext(RendererContext);
  const [inputs, setInputs] = useFixtureState<InputsFixtureState | undefined>(
    'serverInputs'
  );

  // Selecting the fixture again resets it before the server responds. Until
  // then the declared inputs still have the values from before the reset.
  const [outdatedInputs] = useState(
    selectedFixture?.renderKey ? declaredInputs : null
  );

  // This also depends on the current inputs, because fixture state can be replaced
  // with one that doesn't have all declared inputs
  useEffect(() => {
    const newInputs =
      declaredInputs === outdatedInputs
        ? mapValues(declaredInputs, resetInput)
        : declaredInputs;
    setInputs((prevInputs = {}) => {
      const nextInputs = mergeServerInputs(newInputs, prevInputs);
      return isEqual(nextInputs, prevInputs) ? prevInputs : nextInputs;
    });
  }, [declaredInputs, inputs, outdatedInputs, setInputs]);

  return null;
}
