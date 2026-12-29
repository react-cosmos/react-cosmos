// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import React from 'react';
import type { FixtureState } from 'react-cosmos-core';
import { FixtureContext } from 'react-cosmos-renderer/client';
import { ErrorCatch } from './ErrorCatch.js';

it('only retries when fixture state other than server inputs changes', () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  let failing = true;
  function Fixture() {
    if (failing) throw new Error('failed');
    return 'Works';
  }
  const children = <Fixture />;
  const getElement = (fixtureState: FixtureState) => (
    <FixtureContext.Provider
      value={{
        fixtureState,
        setFixtureState: () => {},
        changeFixture: () => {},
      }}
    >
      <ErrorCatch options={{}}>{children}</ErrorCatch>
    </FixtureContext.Provider>
  );

  const { rerender } = render(getElement({}));
  failing = false;
  rerender(getElement({ serverInputs: {} }));
  expect(screen.queryByText('Works')).toBeNull();
  rerender(getElement({ serverInputs: {}, inputs: {} }));
  expect(screen.getByText('Works')).toBeInTheDocument();
  consoleError.mockRestore();
});
