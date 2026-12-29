import { act, render, waitFor } from '@testing-library/react';
import React from 'react';
import type { FixtureId, FixtureParamsState } from 'react-cosmos-core';
import { encodeRendererUrlFixture } from 'react-cosmos-core';
import { RendererContext } from 'react-cosmos-renderer/client';
import { NextRendererProvider } from './NextRendererProvider.js';

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const fixtureId: FixtureId = { path: 'one.js' };
const fixturePath = `/cosmos/${encodeRendererUrlFixture(fixtureId)}`;

let renderer: React.ContextType<typeof RendererContext>;

function ContextReader() {
  renderer = React.useContext(RendererContext);
  return null;
}

function getElement() {
  return (
    <NextRendererProvider
      rendererConfig={{
        rendererUrl: `${window.location.origin}/cosmos/<fixture>`,
        webSocketUrl: null,
      }}
      selectedFixture={{ fixtureId, initialFixtureState: {}, renderKey: 0 }}
      readSearchParams
    >
      <ContextReader />
    </NextRendererProvider>
  );
}

function load(query = '') {
  window.history.replaceState({}, '', fixturePath + query);
  render(getElement());
}

// Next.js only updates the URL after the server responds
function delayNavigation() {
  let resolve: () => void;
  router.replace.mockImplementation(
    () => new Promise<void>(r => (resolve = r))
  );
  return () =>
    act(async () => {
      window.history.replaceState({}, '', router.replace.mock.lastCall![0]);
      resolve();
    });
}

function createYear(currentValue = 2020): FixtureParamsState {
  return { year: { type: 'number', defaultValue: 2020, currentValue } };
}

function setYear(year?: number) {
  act(() => renderer.setFixtureParams!(createYear(year)));
}

function getRequestedUrls() {
  return router.replace.mock.calls.map(([href]) => {
    const { pathname, searchParams } = new URL(href, window.location.origin);
    return { pathname, query: Object.fromEntries(searchParams) };
  });
}

const withYear = (year: number) => ({
  pathname: fixturePath,
  query: { params: JSON.stringify({ year }) },
});
const withoutParams = { pathname: fixturePath, query: {} };

afterEach(() => {
  router.replace.mockReset();
  window.history.replaceState({}, '', '/');
});

it('puts fixture params in the query string', () => {
  load();
  setYear(2025);
  expect(getRequestedUrls()).toEqual([withYear(2025)]);
  // Next.js would add its basePath to a relative URL
  expect(router.replace).toHaveBeenCalledWith(expect.stringMatching(/^http/), {
    scroll: false,
  });
});

it('keeps other query params', () => {
  load('?locked=true&custom=1');
  setYear(2025);
  expect(getRequestedUrls()[0].query).toEqual({
    locked: 'true',
    custom: '1',
    params: '{"year":2025}',
  });
});

it('removes fixture params when all values are default', () => {
  load(`?params=${encodeURIComponent('{"year":2025}')}`);
  setYear();
  expect(getRequestedUrls()).toEqual([withoutParams]);
});

it('ignores values that are already in the URL', () => {
  load(`?params=${encodeURIComponent('{"year":2025}')}`);
  setYear(2025);
  expect(router.replace).not.toHaveBeenCalled();
});

it('keeps shared values that the fixture does not declare', () => {
  load(`?params=${encodeURIComponent('{"currency":"USD","year":2025}')}`);
  setYear(2025);
  expect(router.replace).not.toHaveBeenCalled();
  setYear(2026);
  expect(getRequestedUrls()[0].query).toEqual({
    params: '{"currency":"USD","year":2026}',
  });
});

it('only requests the latest values after the server responds', async () => {
  const finishNavigation = delayNavigation();
  load();
  setYear(2025);
  setYear(2026);
  setYear(2027);
  expect(getRequestedUrls()).toEqual([withYear(2025)]);
  await finishNavigation();
  await waitFor(() =>
    expect(getRequestedUrls()).toEqual([withYear(2025), withYear(2027)])
  );
  await finishNavigation();
});

it('throttles requests when the server responds quickly', async () => {
  load();
  setYear(2025);
  setYear(2026);
  setYear(2027);
  expect(getRequestedUrls()).toEqual([withYear(2025)]);
  await waitFor(() =>
    expect(getRequestedUrls()).toEqual([withYear(2025), withYear(2027)])
  );
});

it('requests the same values again after resetting them', async () => {
  const finishNavigation = delayNavigation();
  load(`?params=${encodeURIComponent('{"year":2025}')}`);
  act(() => renderer.selectFixture(fixtureId, {}));
  setYear(2025);
  await finishNavigation();
  await finishNavigation();
  expect(getRequestedUrls()).toEqual([withoutParams, withYear(2025)]);
});

it('includes fixture params when selecting a fixture', () => {
  load();
  const nextId = { path: 'two.js' };
  act(() => renderer.selectFixture(nextId, { params: createYear(2025) }));
  expect(getRequestedUrls()).toEqual([
    {
      pathname: `/cosmos/${encodeRendererUrlFixture(nextId)}`,
      query: { params: '{"year":2025}' },
    },
  ]);
});

it('removes fixture params when unselecting the fixture', () => {
  load(`?params=${encodeURIComponent('{"year":2025}')}`);
  act(() => renderer.unselectFixture());
  expect(getRequestedUrls()).toEqual([
    { pathname: '/cosmos/index', query: {} },
  ]);
});
