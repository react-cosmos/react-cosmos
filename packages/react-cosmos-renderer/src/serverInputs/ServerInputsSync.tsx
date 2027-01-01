'use client';
import React from 'react';
import type { ServerInputsFixtureState } from 'react-cosmos-core';
import { mergeServerInputs } from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';
import { DeclaredInputsContext } from './DeclaredInputsContext.js';

type Props = {
  children: React.ReactNode;
  declaredInputs: Promise<ServerInputsFixtureState>;
};
export function ServerInputsSync({ children, declaredInputs }: Props) {
  const { requestServerInputs } = React.useContext(RendererContext);
  const [inputs, setInputs] =
    useFixtureState<ServerInputsFixtureState>('serverInputs');
  const editable = requestServerInputs !== undefined;
  const missing = inputs === undefined;

  const sync = React.useCallback(async () => {
    const declared = await declaredInputs;
    if (editable) setInputs(prev => mergeServerInputs(declared, prev));
    else warnAboutInputs(Object.keys(declared));
  }, [declaredInputs, editable, setInputs]);

  // Inputs are synced after each server render, and when the fixture state is
  // replaced with one that doesn't have them
  React.useEffect(() => {
    sync();
  }, [missing, sync]);

  return (
    <DeclaredInputsContext.Provider value={declaredInputs}>
      <ErrorListener onError={sync}>{children}</ErrorListener>
    </DeclaredInputsContext.Provider>
  );
}

function warnAboutInputs(names: string[]) {
  if (names.length > 0 && process.env.NODE_ENV === 'development')
    // Without this the inputs would be missing for no apparent reason
    console.warn(
      `[Cosmos] Server inputs (${names.join(', ')}) always have their default value. ` +
        `To change them in the Cosmos UI, set readSearchParams: true in nextCosmosPage. You can ignore this if you use a static export.`
    );
}

// Effects don't run when the fixture fails on its first render, but the user has
// to be able to change the input value that caused it. The decorators still
// handle the error.
class ErrorListener extends React.Component<{
  children: React.ReactNode;
  onError: () => unknown;
}> {
  componentDidCatch(error: Error) {
    this.props.onError();
    throw error;
  }

  render() {
    return this.props.children;
  }
}
