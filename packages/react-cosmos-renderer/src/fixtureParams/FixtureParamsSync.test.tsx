import { act, render } from '@testing-library/react';
import React from 'react';
import type { FixtureParamsState } from 'react-cosmos-core';
import { RendererProvider } from '../rendererConnect/RendererProvider.js';
import { FixtureParamsSync } from './FixtureParamsSync.js';

const fixtureId = { path: 'one.js' };
const declaredParams: FixtureParamsState = {
  year: { type: 'number', defaultValue: 2026, currentValue: 2026 },
};

const postMessage = vi.fn();
const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

afterEach(() => {
  vi.unstubAllEnvs();
  postMessage.mockClear();
  warn.mockClear();
});

afterAll(() => warn.mockRestore());

async function load(setFixtureParams?: () => void) {
  await act(async () => {
    render(
      <RendererProvider
        rendererId="renderer"
        rendererConnect={{ postMessage, onMessage: () => () => {} }}
        locked={false}
        selectedFixture={null}
        selectFixture={() => {}}
        setFixtureParams={setFixtureParams}
        unselectFixture={() => {}}
        reloadRenderer={() => {}}
      >
        <React.Suspense>
          <FixtureParamsSync
            fixtureId={fixtureId}
            declared={Promise.resolve(declaredParams)}
          />
        </React.Suspense>
      </RendererProvider>
    );
  });
}

it('posts declared params', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  await load(() => {});
  expect(postMessage).toHaveBeenCalledWith({
    type: 'declaredParamsChange',
    payload: { rendererId: 'renderer', fixtureId, declaredParams },
  });
  expect(warn).not.toHaveBeenCalled();
});

it('explains why params are missing from the Cosmos UI', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  await load();
  expect(postMessage).not.toHaveBeenCalled();
  expect(warn).toHaveBeenCalledWith(
    expect.stringMatching(/\(year\).*readSearchParams: true/)
  );
});

it('does not warn in production', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  await load();
  expect(warn).not.toHaveBeenCalled();
});
