import { act, render } from '@testing-library/react';
import React from 'react';
import type { FixtureState } from 'react-cosmos-core';
import { createValue } from 'react-cosmos-core';
import { FixtureContext } from 'react-cosmos-renderer/client';
import { NavigationContext } from './NavigationContext.js';
import { ServerInputsUrlSync } from './ServerInputsUrlSync.js';

const replaceUrl = vi.fn();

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
    <NavigationContext.Provider value={{ navigating, replaceUrl }}>
      <FixtureContext.Provider
        value={{
          fixtureState,
          setFixtureState: () => {},
          changeFixture: () => {},
        }}
      >
        <ServerInputsUrlSync />
      </FixtureContext.Provider>
    </NavigationContext.Provider>
  );
}

function getRequestedQueries() {
  return replaceUrl.mock.calls.map(([href]) =>
    Object.fromEntries(new URL(href).searchParams)
  );
}

beforeEach(() => void vi.useFakeTimers());

afterEach(() => {
  vi.useRealTimers();
  replaceUrl.mockReset();
  window.history.replaceState({}, '', '/');
});

it('requests the last values once the server responds', () => {
  window.history.replaceState({}, '', '?locked=true');
  const { rerender } = render(getElement(2026));
  expect(replaceUrl).not.toHaveBeenCalled();

  rerender(getElement(2025));
  rerender(getElement(2025, true));
  rerender(getElement(2024, true));
  rerender(getElement(2023, true));
  const first = { locked: 'true', inputs: '{"year":2025}' };
  expect(getRequestedQueries()).toEqual([first]);

  window.history.replaceState({}, '', replaceUrl.mock.lastCall![0]);
  rerender(getElement(2023));
  // Requests are also throttled
  expect(getRequestedQueries()).toEqual([first]);
  act(() => void vi.advanceTimersByTime(300));
  const last = { locked: 'true', inputs: '{"year":2023}' };
  expect(getRequestedQueries()).toEqual([first, last]);
});

it('removes default values from the URL', () => {
  const inputs = encodeURIComponent('{"year":2025}');
  window.history.replaceState({}, '', `?inputs=${inputs}`);
  render(getElement(2026));
  expect(getRequestedQueries()).toEqual([{}]);
});

it("keeps shared values that the fixture doesn't declare", () => {
  const inputs = encodeURIComponent('{"currency":"USD"}');
  window.history.replaceState({}, '', `?inputs=${inputs}`);
  const { rerender } = render(getElement(2026));
  expect(replaceUrl).not.toHaveBeenCalled();

  rerender(getElement(2025));
  expect(getRequestedQueries()).toEqual([
    { inputs: '{"currency":"USD","year":2025}' },
  ]);
});
