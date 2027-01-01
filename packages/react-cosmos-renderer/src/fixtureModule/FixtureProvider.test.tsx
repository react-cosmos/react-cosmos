import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import type { FixtureState } from 'react-cosmos-core';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { createNoopRendererConnect } from '../rendererConnect/createNoopRendererConnect.js';
import { RendererProvider } from '../rendererConnect/RendererProvider.js';
import { FixtureProvider } from './FixtureProvider.js';

const fixtureId = { path: 'one.js' };
const rendererConnect = createNoopRendererConnect();

function Counter() {
  const [count, setCount] = React.useState(0);
  const [theme = 'light'] = useFixtureState<string>('theme');
  return (
    <button onClick={() => setCount(count + 1)}>{`${theme} ${count}`}</button>
  );
}

// In Next.js the client keeps the same elements when the fixture is selected
// again, because they come from the server
const children = (
  <FixtureProvider
    fixtureId={fixtureId}
    fixtureItem={{ type: 'single' }}
    fixtureOptions={{}}
    lazy={false}
  >
    <Counter />
  </FixtureProvider>
);

function getElement(renderKey: number, initialFixtureState: FixtureState) {
  return (
    <RendererProvider
      rendererId="renderer"
      rendererConnect={rendererConnect}
      locked={false}
      selectedFixture={{ fixtureId, initialFixtureState, renderKey }}
      selectFixture={() => {}}
      unselectFixture={() => {}}
      reloadRenderer={() => {}}
    >
      {children}
    </RendererProvider>
  );
}

it('resets the fixture when the render key changes', () => {
  const { rerender } = render(getElement(0, {}));
  const getButton = () => screen.getByRole('button');
  fireEvent.click(getButton());
  expect(getButton()).toHaveTextContent('light 1');

  rerender(getElement(1, { theme: 'dark' }));
  expect(getButton()).toHaveTextContent('dark 0');
});
