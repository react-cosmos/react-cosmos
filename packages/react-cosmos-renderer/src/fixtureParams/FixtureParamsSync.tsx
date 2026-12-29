'use client';
import React from 'react';
import type { FixtureParamsState } from 'react-cosmos-core';
import { mergeFixtureParams } from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';
import { DeclaredParamsContext } from './DeclaredParamsContext.js';

type Props = {
  children: React.ReactNode;
  declaredParams: Promise<FixtureParamsState>;
};
export function FixtureParamsSync({ children, declaredParams }: Props) {
  const { setFixtureParams } = React.useContext(RendererContext);
  const [params, setParams] = useFixtureState<FixtureParamsState>('params');
  const editable = setFixtureParams !== undefined;
  const missing = params === undefined;

  const sync = React.useCallback(async () => {
    const declared = await declaredParams;
    if (editable) setParams(prev => mergeFixtureParams(declared, prev));
    else warnAboutParams(Object.keys(declared));
  }, [declaredParams, editable, setParams]);

  // Params are synced after each server render, and when the fixture state is
  // replaced with one that doesn't have them
  React.useEffect(() => {
    sync();
  }, [missing, sync]);

  return (
    <DeclaredParamsContext.Provider value={declaredParams}>
      <ErrorListener onError={sync}>{children}</ErrorListener>
    </DeclaredParamsContext.Provider>
  );
}

function warnAboutParams(names: string[]) {
  if (names.length > 0 && process.env.NODE_ENV === 'development')
    // Without this the Params panel would be missing for no apparent reason
    console.warn(
      `[Cosmos] Fixture params (${names.join(', ')}) always have their default value. ` +
        `To change them in the Cosmos UI, set readSearchParams: true in nextCosmosPage. You can ignore this if you use a static export.`
    );
}

// Effects don't run when the fixture fails on its first render, but the user has
// to be able to change the param value that caused it. The decorators still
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
