// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import React from 'react';
import type { FixtureState } from 'react-cosmos-core';
import { FixtureContext } from 'react-cosmos-renderer/client';
import { ErrorCatch } from './ErrorCatch.js';

function Throw({ message }: { message: string }): React.ReactNode {
  throw new Error(message);
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

it('catches errors again while another update is pending', async () => {
  const never = new Promise<React.ReactNode>(() => {});
  let suspend: () => void;
  function Pending() {
    const [promise, setPromise] = React.useState<Promise<React.ReactNode>>();
    suspend = () => React.startTransition(() => setPromise(never));
    return promise ? React.use(promise) : null;
  }

  const getElement = (message: string) => (
    <>
      <React.Suspense>
        <Pending />
      </React.Suspense>
      <ErrorCatch options={{}}>
        <Throw message={message} />
      </ErrorCatch>
    </>
  );

  const { rerender } = render(getElement('first'));
  await act(async () => suspend());
  rerender(getElement('second'));
  expect(await screen.findByText(/^second/)).toBeInTheDocument();
  rerender(getElement('third'));
  expect(await screen.findByText(/^third/)).toBeInTheDocument();
});

it('only retries when fixture state other than server inputs changes', () => {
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
});
