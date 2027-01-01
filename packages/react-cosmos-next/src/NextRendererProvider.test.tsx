import { act, render, waitFor } from '@testing-library/react';
import React from 'react';
import type { FixtureId, ServerInputsFixtureState } from 'react-cosmos-core';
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

function getElement(children?: React.ReactNode) {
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
      {children}
    </NextRendererProvider>
  );
}

function load(query = '', children?: React.ReactNode) {
  window.history.replaceState({}, '', fixturePath + query);
  render(getElement(children));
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

function createYear(currentValue = 2020): ServerInputsFixtureState {
  return { year: { type: 'number', defaultValue: 2020, currentValue } };
}

function setYear(year?: number) {
  act(() => renderer.requestServerInputs!(createYear(year)));
}

function getRequestedUrls() {
  return router.replace.mock.calls.map(([href]) => {
    const { pathname, searchParams } = new URL(href, window.location.origin);
    return { pathname, query: Object.fromEntries(searchParams) };
  });
}

const withYear = (year: number) => ({
  pathname: fixturePath,
  query: { inputs: JSON.stringify({ year }) },
});
const withoutInputs = { pathname: fixturePath, query: {} };

afterEach(() => {
  router.replace.mockReset();
  window.history.replaceState({}, '', '/');
});

it('puts server inputs in the query string', () => {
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
    inputs: '{"year":2025}',
  });
});

it('removes server inputs when all values are default', () => {
  load(`?inputs=${encodeURIComponent('{"year":2025}')}`);
  setYear();
  expect(getRequestedUrls()).toEqual([withoutInputs]);
});

it('ignores values that are already in the URL', () => {
  load(`?inputs=${encodeURIComponent('{"year":2025}')}`);
  setYear(2025);
  expect(router.replace).not.toHaveBeenCalled();
});

it('keeps shared values that the fixture does not declare', () => {
  load(`?inputs=${encodeURIComponent('{"currency":"USD","year":2025}')}`);
  setYear(2025);
  expect(router.replace).not.toHaveBeenCalled();
  setYear(2026);
  expect(getRequestedUrls()[0].query).toEqual({
    inputs: '{"currency":"USD","year":2026}',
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

it('requests values that change while requesting previous ones', async () => {
  let changeYear!: (year: number) => void;
  // Fixture inputs are sent from an effect
  function YearSetter() {
    const [year, setState] = React.useState<number>();
    React.useEffect(() => {
      if (year) renderer.requestServerInputs!(createYear(year));
    }, [year]);
    changeYear = setState;
    return null;
  }

  load('', <YearSetter />);
  act(() => {
    renderer.requestServerInputs!(createYear(2025));
    changeYear(2026);
  });
  await waitFor(() =>
    expect(getRequestedUrls()).toEqual([withYear(2025), withYear(2026)])
  );
});

it('requests the same values again after resetting them', async () => {
  const finishNavigation = delayNavigation();
  load(`?inputs=${encodeURIComponent('{"year":2025}')}`);
  act(() => renderer.selectFixture(fixtureId, {}));
  setYear(2025);
  await finishNavigation();
  await finishNavigation();
  expect(getRequestedUrls()).toEqual([withoutInputs, withYear(2025)]);
});

it('includes server inputs when selecting a fixture', () => {
  load();
  const nextId = { path: 'two.js' };
  act(() => renderer.selectFixture(nextId, { serverInputs: createYear(2025) }));
  expect(getRequestedUrls()).toEqual([
    {
      pathname: `/cosmos/${encodeRendererUrlFixture(nextId)}`,
      query: { inputs: '{"year":2025}' },
    },
  ]);
});

it('changes the render key when selecting the same fixture', () => {
  load();
  setYear(2025);
  expect(renderer.selectedFixture?.renderKey).toBe(0);
  act(() => renderer.selectFixture(fixtureId, {}));
  expect(renderer.selectedFixture?.renderKey).toBe(1);
});

it('removes server inputs when unselecting the fixture', () => {
  load(`?inputs=${encodeURIComponent('{"year":2025}')}`);
  act(() => renderer.unselectFixture());
  expect(getRequestedUrls()).toEqual([
    { pathname: '/cosmos/index', query: {} },
  ]);
});
