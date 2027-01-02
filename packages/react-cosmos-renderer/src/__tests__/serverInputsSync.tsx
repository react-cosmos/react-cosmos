import React from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';
import { createValue, uuid } from 'react-cosmos-core';
import { ServerInputsSync } from '../serverInputs/ServerInputsSync.js';
import { testRenderer } from '../testHelpers/testRenderer.js';
import { wrapDefaultExport } from '../testHelpers/wrapDefaultExport.js';

// These tests run in the browser, where fixtures aren't rendered by a server.
// The fixtures render ServerInputsSync directly, and updating them stands in for
// a server response.

const rendererId = uuid();
const fixtureId = { path: 'first' };

function createInput(defaultValue: number, currentValue = defaultValue) {
  return {
    type: 'standard' as const,
    defaultValue: createValue(defaultValue),
    currentValue: createValue(currentValue),
  };
}

function createFixtures(declaredInputState: InputsFixtureState) {
  return wrapDefaultExport({
    first: () => <ServerInputsSync declaredInputState={declaredInputState} />,
  });
}

function stateChange(serverInputs: InputsFixtureState) {
  return {
    rendererId,
    fixtureId,
    fixtureState: expect.objectContaining({ serverInputs }),
  };
}

const fixtures = createFixtures({ year: createInput(2026, 2025) });

testRenderer(
  'adds server inputs again when fixture state is replaced',
  { rendererId, fixtures, selectedFixtureId: fixtureId },
  async ({ fixtureStateChange, setFixtureState, clearResponses }) => {
    await fixtureStateChange(stateChange({ year: createInput(2026, 2025) }));
    clearResponses();
    setFixtureState({ rendererId, fixtureId, fixtureState: {} });
    await fixtureStateChange(stateChange({ year: createInput(2026, 2025) }));
  }
);

testRenderer(
  'keeps server inputs changed before the server responds',
  { rendererId, fixtures, selectedFixtureId: fixtureId },
  async ({ fixtureStateChange, setFixtureState, update }) => {
    await fixtureStateChange(stateChange({ year: createInput(2026, 2025) }));
    setFixtureState({
      rendererId,
      fixtureId,
      fixtureState: { serverInputs: { year: createInput(2026, 2024) } },
    });
    await update({
      rendererId,
      fixtures: createFixtures({
        year: createInput(2026, 2025),
        month: createInput(1),
      }),
      selectedFixtureId: fixtureId,
    });
    await fixtureStateChange(
      stateChange({ year: createInput(2026, 2024), month: createInput(1) })
    );
  }
);

testRenderer(
  'resets server inputs before the server responds',
  { rendererId, fixtures, selectedFixtureId: fixtureId },
  async ({ fixtureStateChange, selectFixture }) => {
    await fixtureStateChange(stateChange({ year: createInput(2026, 2025) }));
    selectFixture({ rendererId, fixtureId, fixtureState: {} });
    await fixtureStateChange(stateChange({ year: createInput(2026) }));
  }
);
