import type { ServerInputsFixtureState, FixtureState } from 'react-cosmos-core';
import { fixtureStateByName } from 'react-cosmos-core';
import type { State } from './index.js';

// Fixture state is lost when leaving a fixture, except for shared inputs
export function saveSharedInputs(prevState: State): State {
  const inputs = fixtureStateByName<ServerInputsFixtureState>(
    prevState.fixtureState,
    'serverInputs'
  );
  const shared = Object.entries(inputs ?? {}).filter(([, i]) => i.shared);
  if (shared.length === 0) return prevState;

  return {
    ...prevState,
    sharedInputs: { ...prevState.sharedInputs, ...Object.fromEntries(shared) },
  };
}

export function getInitialFixtureState({
  globalFixtureState,
  sharedInputs,
}: State): FixtureState {
  return Object.keys(sharedInputs).length > 0
    ? { ...globalFixtureState, serverInputs: sharedInputs }
    : globalFixtureState;
}
