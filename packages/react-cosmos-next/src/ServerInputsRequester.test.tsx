import { render } from '@testing-library/react';
import React from 'react';
import type { FixtureState } from 'react-cosmos-core';
import { createValue } from 'react-cosmos-core';
import { FixtureContext } from 'react-cosmos-renderer/client';
import { NavigationContext } from './NavigationContext.js';
import { ServerInputsRequester } from './ServerInputsRequester.js';

const navigate = vi.fn();

function getElement(year: number, navigating = false) {
  const fixtureState: FixtureState = {
    serverInputs: {
      year: {
        type: 'standard',
        defaultValue: createValue(2026),
        currentValue: createValue(year),
      },
    },
  };
  return (
    <NavigationContext.Provider value={{ navigating, navigate }}>
      <FixtureContext.Provider
        value={{
          fixtureState,
          setFixtureState: () => {},
          changeFixture: () => {},
        }}
      >
        <ServerInputsRequester />
      </FixtureContext.Provider>
    </NavigationContext.Provider>
  );
}

function getRequestedQueries() {
  return navigate.mock.calls.map(([href]) =>
    Object.fromEntries(new URL(href).searchParams)
  );
}

afterEach(() => {
  navigate.mockReset();
  window.history.replaceState({}, '', '/');
});

it('requests the last values once the server responds', () => {
  window.history.replaceState({}, '', '?locked=true');
  const { rerender } = render(getElement(2026));
  expect(navigate).not.toHaveBeenCalled();

  rerender(getElement(2025));
  rerender(getElement(2025, true));
  rerender(getElement(2024, true));
  rerender(getElement(2023, true));
  const first = { locked: 'true', inputs: '{"year":2025}' };
  expect(getRequestedQueries()).toEqual([first]);

  window.history.replaceState({}, '', navigate.mock.lastCall![0]);
  rerender(getElement(2023));
  const last = { locked: 'true', inputs: '{"year":2023}' };
  expect(getRequestedQueries()).toEqual([first, last]);
});

it('removes default values from the URL', () => {
  const inputs = encodeURIComponent('{"year":2025}');
  window.history.replaceState({}, '', `?inputs=${inputs}`);
  render(getElement(2026));
  expect(getRequestedQueries()).toEqual([{}]);
});
