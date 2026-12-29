import type { FixtureParamsState, FixtureState } from 'react-cosmos-core';
import { fixtureStateByName } from 'react-cosmos-core';
import type { State } from './index.js';

// Fixture state is lost when leaving a fixture, except for shared params
export function saveSharedParams(prevState: State): State {
  const params = fixtureStateByName<FixtureParamsState>(
    prevState.fixtureState,
    'params'
  );
  const shared = Object.entries(params ?? {}).filter(([, p]) => p.shared);
  if (shared.length === 0) return prevState;

  return {
    ...prevState,
    sharedParams: { ...prevState.sharedParams, ...Object.fromEntries(shared) },
  };
}

export function getInitialFixtureState({
  globalFixtureState,
  sharedParams,
}: State): FixtureState {
  return Object.keys(sharedParams).length > 0
    ? { ...globalFixtureState, params: sharedParams }
    : globalFixtureState;
}
