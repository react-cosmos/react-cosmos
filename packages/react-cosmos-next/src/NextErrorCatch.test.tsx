import { act, render, screen } from '@testing-library/react';
import React from 'react';
import type { FixtureState } from 'react-cosmos-core';
import { FixtureContext } from 'react-cosmos-renderer/client';
import { NextErrorCatch } from './NextErrorCatch.js';

function Throw({ error }: { error: Error }): React.ReactNode {
  throw error;
}

// React and jsdom report caught errors, which are expected here
const onWindowError = (e: ErrorEvent) => e.preventDefault();

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  window.addEventListener('error', onWindowError);
});

afterEach(() => {
  vi.restoreAllMocks();
  window.removeEventListener('error', onWindowError);
});

it('recovers when the server renders the fixture again', () => {
  const { rerender } = render(
    <NextErrorCatch options={{}}>
      <Throw error={new Error('first')} />
    </NextErrorCatch>
  );
  expect(screen.getByText(/^first/)).toBeInTheDocument();

  rerender(
    <NextErrorCatch options={{}}>
      <Throw error={new Error('second')} />
    </NextErrorCatch>
  );
  expect(screen.getByText(/^second/)).toBeInTheDocument();

  rerender(
    <NextErrorCatch options={{}}>
      <p>fixed</p>
    </NextErrorCatch>
  );
  expect(screen.getByText('fixed')).toBeInTheDocument();
  expect(screen.queryByText(/^second/)).toBeNull();
});

it('recovers when the fixture state changes', () => {
  let setFixtureState: (fixtureState: FixtureState) => void;

  function Fixture() {
    const { fixtureState } = React.useContext(FixtureContext);
    if (fixtureState.broken) throw new Error('broken');
    return <p>works</p>;
  }

  // Changes in fixture state don't create new children
  const children = <Fixture />;

  function Provider() {
    const [fixtureState, setState] = React.useState<FixtureState>({
      broken: true,
    });
    setFixtureState = setState;
    return (
      <FixtureContext.Provider
        value={{
          fixtureState,
          setFixtureState: () => {},
          changeFixture: () => {},
        }}
      >
        <NextErrorCatch options={{}}>{children}</NextErrorCatch>
      </FixtureContext.Provider>
    );
  }

  render(<Provider />);
  expect(screen.getByText(/^broken/)).toBeInTheDocument();

  act(() => setFixtureState({}));
  expect(screen.getByText('works')).toBeInTheDocument();
});

it.each(['NEXT_HTTP_ERROR_FALLBACK;404', 'NEXT_NOT_FOUND'])(
  'shows when the fixture is not found (%s)',
  digest => {
    render(
      <NextErrorCatch options={{}}>
        <Throw error={Object.assign(new Error(digest), { digest })} />
      </NextErrorCatch>
    );
    expect(
      screen.getByText(/^Fixture called notFound\(\)/)
    ).toBeInTheDocument();
  }
);

it('leaves redirects to Next.js', () => {
  const error = Object.assign(new Error('redirect'), {
    digest: 'NEXT_REDIRECT;replace;/login;307;',
  });
  expect(() =>
    render(
      <NextErrorCatch options={{}}>
        <Throw error={error} />
      </NextErrorCatch>
    )
  ).toThrow('redirect');
});
