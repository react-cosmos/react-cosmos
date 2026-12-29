import { render } from '@testing-library/react';
import React from 'react';
import { RendererProvider } from '../rendererConnect/RendererProvider.js';
import { FixtureProvider } from './FixtureProvider.js';

const postMessage = vi.fn();
const rendererConnect = { postMessage, onMessage: () => () => {} };

function getElement(fixtureOptions: {}) {
  return (
    <RendererProvider
      rendererId="mockRendererId"
      rendererConnect={rendererConnect}
      locked={false}
      selectedFixture={null}
      selectFixture={() => {}}
      unselectFixture={() => {}}
      reloadRenderer={() => {}}
    >
      <FixtureProvider
        fixtureId={{ path: 'one.js' }}
        fixtureItem={{ type: 'single' }}
        fixtureOptions={fixtureOptions}
        lazy={false}
      >
        {null}
      </FixtureProvider>
    </RendererProvider>
  );
}

it('only posts fixtureLoaded again when its contents change', () => {
  const { rerender } = render(getElement({ foo: 1 }));
  rerender(getElement({ foo: 1 }));
  expect(postMessage).toHaveBeenCalledTimes(1);

  rerender(getElement({ foo: 2 }));
  expect(postMessage).toHaveBeenCalledTimes(2);
  expect(postMessage).toHaveBeenLastCalledWith({
    type: 'fixtureLoaded',
    payload: {
      rendererId: 'mockRendererId',
      fixture: { type: 'single' },
      fixtureOptions: { foo: 2 },
    },
  });
});
