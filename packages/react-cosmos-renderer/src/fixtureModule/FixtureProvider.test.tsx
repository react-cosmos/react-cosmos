import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ContextType } from 'react';
import React, { useContext, useState } from 'react';
import { useFixtureState } from '../fixture/useFixtureState.js';
import { createNoopRendererConnect } from '../rendererConnect/createNoopRendererConnect.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';
import { RendererProvider } from '../rendererConnect/RendererProvider.js';
import { FixtureProvider } from './FixtureProvider.js';

const fixtureId = { path: 'one.js' };
const rendererConnect = createNoopRendererConnect();

let selectFixture: ContextType<typeof RendererContext>['selectFixture'];

function Counter() {
  ({ selectFixture } = useContext(RendererContext));
  const [count, setCount] = useState(0);
  const [theme = 'light'] = useFixtureState<string>('theme');
  return (
    <button onClick={() => setCount(count + 1)}>{`${theme} ${count}`}</button>
  );
}

// The selected fixture stays the same here, like when it comes from the URL and
// another page has to load first
beforeEach(() => {
  render(
    <RendererProvider
      rendererId="renderer"
      rendererConnect={rendererConnect}
      locked={false}
      selectedFixtureId={fixtureId}
      selectFixture={() => {}}
      unselectFixture={() => {}}
      reloadRenderer={() => {}}
    >
      <FixtureProvider
        fixtureId={fixtureId}
        fixtureItem={{ type: 'single' }}
        fixtureOptions={{}}
        lazy={false}
      >
        <Counter />
      </FixtureProvider>
    </RendererProvider>
  );
  fireEvent.click(screen.getByRole('button'));
  expect(screen.getByRole('button')).toHaveTextContent('light 1');
});

it('resets the fixture when selecting it again', () => {
  act(() => selectFixture({ ...fixtureId }, { theme: 'dark' }));
  expect(screen.getByRole('button')).toHaveTextContent('dark 0');
});

it('keeps the fixture as it is when selecting another one', () => {
  act(() => selectFixture({ path: 'two.js' }, { theme: 'dark' }));
  expect(screen.getByRole('button')).toHaveTextContent('light 1');
});
