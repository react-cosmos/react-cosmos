import { waitFor } from '@testing-library/dom';
import { fireEvent } from '@testing-library/react';
import React, { useEffect } from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';
import { createValue, uuid } from 'react-cosmos-core';
import { ServerInputsStateSync } from '../serverInputs/ServerInputsStateSync.js';
import { useServerInputs } from '../serverInputs/useServerInputs.js';
import { testRenderer } from '../testHelpers/testRenderer.js';
import { wrapDefaultExport } from '../testHelpers/wrapDefaultExport.js';

// These tests run in the browser, where fixtures aren't rendered by a server.
// The fixtures render ServerInputsStateSync directly.

const rendererId = uuid();
const fixtureId = { path: 'first' };

function createInputs(year: number, desc = false): InputsFixtureState {
  return {
    year: { type: 'number', defaultValue: 2026, currentValue: year },
    desc: {
      type: 'standard',
      defaultValue: createValue(false),
      currentValue: createValue(desc),
    },
  };
}

function createArgs(fixture: React.ReactNode, editable = true) {
  return {
    rendererId,
    fixtures: wrapDefaultExport({
      first: () => (
        <ServerInputsStateSync
          editable={editable}
          renderedInputs={createInputs(2025)}
        >
          {fixture}
        </ServerInputsStateSync>
      ),
    }),
    selectedFixtureId: fixtureId,
  };
}

function Button({ change }: { change: {} }) {
  const [inputs, updateInputs] = useServerInputs();
  return (
    <button onClick={() => updateInputs(change)}>
      {JSON.stringify(inputs)}
    </button>
  );
}

const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
afterEach(() => void warn.mockClear());
afterAll(() => warn.mockRestore());

testRenderer(
  'reads and changes server inputs',
  createArgs(<Button change={{ desc: true }} />),
  async ({ renderer, rootText, fixtureStateChange, setFixtureState }) => {
    expect(rootText()).toBe('{"year":2025,"desc":false}');

    setFixtureState({
      rendererId,
      fixtureId,
      fixtureState: { serverInputs: createInputs(2024) },
    });
    await waitFor(() => expect(rootText()).toBe('{"year":2024,"desc":false}'));

    fireEvent.click(renderer.getByRole('button'));
    expect(rootText()).toBe('{"year":2024,"desc":true}');
    await fixtureStateChange({
      rendererId,
      fixtureId,
      fixtureState: expect.objectContaining({
        serverInputs: createInputs(2024, true),
      }),
    });
  }
);

testRenderer(
  'ignores values that server inputs do not accept',
  createArgs(<Button change={{ desc: 'yes', unknown: 1 }} />),
  async ({ renderer, rootText }) => {
    fireEvent.click(renderer.getByRole('button'));
    expect(rootText()).toBe('{"year":2025,"desc":false}');
    expect(warn).toHaveBeenCalledTimes(2);
  }
);

testRenderer(
  'does not change server inputs that are not editable',
  createArgs(<Button change={{ desc: true }} />, false),
  async ({ renderer, rootText }) => {
    fireEvent.click(renderer.getByRole('button'));
    expect(rootText()).toBe('{"year":2025,"desc":false}');
  }
);

function ChangeOnMount() {
  const [inputs, updateInputs] = useServerInputs();
  useEffect(() => updateInputs({ desc: true }), [updateInputs]);
  return JSON.stringify(inputs);
}

testRenderer(
  'resets other server inputs when one is changed on mount',
  createArgs(<ChangeOnMount />),
  async ({ rootText, selectFixture }) => {
    await waitFor(() => expect(rootText()).toBe('{"year":2025,"desc":true}'));
    selectFixture({ rendererId, fixtureId, fixtureState: {} });
    await waitFor(() => expect(rootText()).toBe('{"year":2026,"desc":true}'));
  }
);
