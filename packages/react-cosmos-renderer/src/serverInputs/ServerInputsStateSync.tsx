'use client';
import type { ReactNode } from 'react';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';
import { isEqual, mapValues, resetInput } from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';
import { ServerInputsContext } from './ServerInputsContext.js';
import { mergeServerInputs } from './serverInputsState.js';

type Props = {
  children?: ReactNode;
  // Inputs from the last server render, with the values it used
  renderedInputs: InputsFixtureState;
  // False when the server can't render the fixture with other values
  editable: boolean;
};

// Adds the inputs declared by the fixture to fixture state, which is how they
// get to the Cosmos UI. Fixture state can be ahead of the server:
// - Values changed during a request are kept when the server responds.
// - The UI can send fixture state from before an input was declared. The
//   missing input is added again.
// - Selecting the fixture again resets it right away, while the old server
//   output is still rendered. Its values are ignored until the server responds.
export function ServerInputsStateSync({
  children,
  renderedInputs,
  editable,
}: Props) {
  const { selectedFixture } = useContext(RendererContext);
  const [inputs, setInputs] = useFixtureState<InputsFixtureState | undefined>(
    'serverInputs'
  );

  // Reselecting the fixture clears its state and mounts this component again. The
  // inputs still have the old values until the server renders the fixture again.
  const [initialInputs] = useState(renderedInputs);
  const reselected = Boolean(selectedFixture?.renderKey);
  const outdatedByReselect = reselected && renderedInputs === initialInputs;

  const incomingInputs = useMemo(
    () =>
      outdatedByReselect
        ? mapValues(renderedInputs, resetInput)
        : renderedInputs,
    [outdatedByReselect, renderedInputs]
  );

  useEffect(() => {
    if (!editable) return warnAboutInputs(Object.keys(incomingInputs));

    setInputs((prevInputs = {}) => {
      const mergedInputs = mergeServerInputs(incomingInputs, prevInputs);
      // Returning the same object keeps this effect from running again
      return isEqual(mergedInputs, prevInputs) ? prevInputs : mergedInputs;
    });
  }, [editable, incomingInputs, inputs, setInputs]);

  const contextValue = useMemo(
    () => ({ incomingInputs, editable }),
    [editable, incomingInputs]
  );

  return (
    <ServerInputsContext.Provider value={contextValue}>
      {children}
    </ServerInputsContext.Provider>
  );
}

// Without this the inputs would be missing from the panel for no apparent reason
function warnAboutInputs(names: string[]) {
  if (names.length > 0 && process.env.NODE_ENV === 'development')
    console.warn(
      `[Cosmos] Server inputs (${names.join(', ')}) always have their default value. ` +
        `To change them in the Cosmos UI, set readSearchParams: true in nextCosmosPage. You can ignore this if you use a static export.`
    );
}
