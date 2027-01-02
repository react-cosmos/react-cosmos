import React from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';
import { createValue, uuid } from 'react-cosmos-core';
import { AfterMount } from '../serverInputs/AfterMount.js';
import { ServerInputsStateSync } from '../serverInputs/ServerInputsStateSync.js';
import { testRenderer } from '../testHelpers/testRenderer.js';
import { wrapDefaultExport } from '../testHelpers/wrapDefaultExport.js';

// These tests run in the browser, where fixtures aren't rendered by a server.
// The fixtures render ServerInputsStateSync directly, and updating them stands in for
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

function createFixtures(renderedInputs: InputsFixtureState) {
  return wrapDefaultExport({
    first: () => (
      <ServerInputsStateSync editable renderedInputs={renderedInputs} />
    ),
  });
}

function stateChange(serverInputs: InputsFixtureState) {
  return {
    rendererId,
    fixtureId,
    fixtureState: expect.objectContaining({ serverInputs }),
  };
}

// React logs the errors it catches
const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
afterAll(() => consoleError.mockRestore());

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

class ErrorDecorator extends React.Component<{ children: React.ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? 'Failed' : this.props.children;
  }
}

testRenderer(
  'adds server inputs when the fixture fails',
  {
    rendererId,
    fixtures: wrapDefaultExport({
      first: () => (
        <ErrorDecorator>
          <ServerInputsStateSync
            editable
            renderedInputs={{ year: createInput(2026, 2025) }}
          >
            <AfterMount>
              <Failure />
            </AfterMount>
          </ServerInputsStateSync>
        </ErrorDecorator>
      ),
    }),
    selectedFixtureId: fixtureId,
  },
  async ({ fixtureStateChange, rootText }) => {
    await fixtureStateChange(stateChange({ year: createInput(2026, 2025) }));
    expect(rootText()).toBe('Failed');
  }
);

function Failure(): React.ReactNode {
  throw new Error('failed');
}
