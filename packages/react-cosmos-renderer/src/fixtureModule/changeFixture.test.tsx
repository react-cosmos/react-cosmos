import { render } from '@testing-library/react';
import React from 'react';
import { FixtureContext } from '../fixture/FixtureContext.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';
import { FixtureProvider } from './FixtureProvider.js';

const postMessage = vi.fn();

let changeFixture: React.ContextType<typeof FixtureContext>['changeFixture'];

function ContextReader() {
  ({ changeFixture } = React.useContext(FixtureContext));
  return null;
}

function Fixture() {
  const context = React.useContext(RendererContext);
  const value = React.useMemo(
    () => ({
      ...context,
      rendererId: 'renderer',
      rendererConnect: { postMessage, onMessage: () => () => {} },
    }),
    [context]
  );
  return (
    <RendererContext.Provider value={value}>
      <FixtureProvider
        fixtureId={{ path: 'one.js' }}
        fixtureItem={{ type: 'single' }}
        fixtureOptions={{}}
        lazy={false}
      >
        <ContextReader />
      </FixtureProvider>
    </RendererContext.Provider>
  );
}

// toStrictEqual is used because toEqual ignores undefined properties
it('leaves the name out when changing to a fixture without one', () => {
  render(<Fixture />);

  changeFixture('two.js');
  expect(postMessage.mock.lastCall![0]).toStrictEqual({
    type: 'fixtureChange',
    payload: { rendererId: 'renderer', fixtureId: { path: 'two.js' } },
  });

  changeFixture('two.js', 'name');
  expect(postMessage.mock.lastCall![0]).toStrictEqual({
    type: 'fixtureChange',
    payload: {
      rendererId: 'renderer',
      fixtureId: { path: 'two.js', name: 'name' },
    },
  });
});
