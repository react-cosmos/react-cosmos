import { act, render } from '@testing-library/react';
import React from 'react';
import type { FixtureId } from 'react-cosmos-core';
import { encodeRendererUrlFixture } from 'react-cosmos-core';
import { RendererContext } from 'react-cosmos-renderer/client';
import { NextRendererProvider } from './NextRendererProvider.js';

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(),
}));

const fixtureId: FixtureId = { path: 'one.js' };
const selectedFixture = { fixtureId, initialFixtureState: {}, renderKey: 0 };

let renderer: React.ContextType<typeof RendererContext>;

function ContextReader() {
  renderer = React.useContext(RendererContext);
  return null;
}

beforeEach(() => {
  router.replace.mockReset();
  render(
    <NextRendererProvider
      rendererConfig={{
        rendererUrl: '/cosmos/<fixture>',
        webSocketUrl: null,
      }}
      selectedFixture={selectedFixture}
    >
      <ContextReader />
    </NextRendererProvider>
  );
});

it('resets the fixture when selecting it again', () => {
  const fixtureState = { darkMode: true };
  act(() => renderer.selectFixture({ ...fixtureId }, fixtureState));
  expect(renderer.selectedFixture).toEqual({
    fixtureId,
    initialFixtureState: fixtureState,
    renderKey: 1,
  });
  // The server also renders the fixture again
  expect(router.replace).toHaveBeenCalledWith(
    `/cosmos/${encodeRendererUrlFixture(fixtureId)}`
  );
});

it('does not reset the current fixture when selecting another one', () => {
  const nextId = { path: 'two.js' };
  act(() => renderer.selectFixture(nextId, {}));
  expect(renderer.selectedFixture).toEqual(selectedFixture);
  expect(router.replace).toHaveBeenCalledWith(
    `/cosmos/${encodeRendererUrlFixture(nextId)}`
  );
});
