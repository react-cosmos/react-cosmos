import { waitFor } from '@testing-library/dom';
import type { FixtureId, FixtureParamsState } from 'react-cosmos-core';
import { loadPlugins, resetPlugins } from 'react-plugin';
import {
  getRendererCoreMethods,
  getRouterContext,
  mockCore,
  mockNotifications,
  mockRouter,
  onRendererCore,
} from '../../../testHelpers/pluginMocks.js';
import { register } from '../index.js';
import { mockRendererReady } from '../testHelpers/index.js';

beforeEach(register);

afterEach(resetPlugins);

const rendererId = 'mockRendererId';
const fixtureId: FixtureId = { path: 'ein.js' };
const nextFixtureId: FixtureId = { path: 'zwei.js' };

function createParams(currency: string, year: number): FixtureParamsState {
  return {
    currency: {
      type: 'select',
      options: ['EUR', 'USD'],
      defaultValue: 'EUR',
      currentValue: currency,
      shared: true,
    },
    year: { type: 'number', defaultValue: 2026, currentValue: year },
  };
}

const params = createParams('USD', 2025);
const sharedParams = { currency: params.currency };

async function load() {
  mockCore();
  mockRouter({ getSelectedFixtureId: () => fixtureId });
  mockNotifications();
  loadPlugins();

  const { request } = onRendererCore();
  mockRendererReady(rendererId, fixtureId);
  getRendererCoreMethods().receiveResponse({
    type: 'fixtureStateChange',
    payload: { rendererId, fixtureId, fixtureState: { params } },
  });
  await waitFor(() =>
    expect(getRendererCoreMethods().getAllFixtureState()).toEqual({ params })
  );
  return request;
}

function selectRequest(id: FixtureId, fixtureState: {}) {
  return {
    type: 'selectFixture',
    payload: { rendererId, fixtureId: id, fixtureState },
  };
}

it('carries over shared params to the next fixture', async () => {
  const request = await load();
  getRouterContext().emit('fixtureSelect', nextFixtureId);
  await waitFor(() =>
    expect(request).toHaveBeenLastCalledWith(
      expect.any(Object),
      selectRequest(nextFixtureId, { params: sharedParams })
    )
  );
  expect(getRendererCoreMethods().getAllFixtureState()).toEqual({});
});

it('remembers shared params when no fixture is selected', async () => {
  const request = await load();
  getRouterContext().emit('fixtureUnselect');
  getRouterContext().emit('fixtureSelect', nextFixtureId);
  await waitFor(() =>
    expect(request).toHaveBeenLastCalledWith(
      expect.any(Object),
      selectRequest(nextFixtureId, { params: sharedParams })
    )
  );
});

it('remembers shared params when the renderer reloads', async () => {
  const request = await load();
  mockRendererReady(rendererId);
  await waitFor(() =>
    expect(request).toHaveBeenLastCalledWith(
      expect.any(Object),
      selectRequest(fixtureId, { params: sharedParams })
    )
  );
});

it('only resets other params when reselecting the fixture', async () => {
  const request = await load();
  getRouterContext().emit('fixtureReselect', fixtureId);

  const fixtureState = { params: createParams('USD', 2026) };
  await waitFor(() =>
    expect(getRendererCoreMethods().getAllFixtureState()).toEqual(fixtureState)
  );
  expect(request).toHaveBeenCalledWith(
    expect.any(Object),
    selectRequest(fixtureId, { params: sharedParams })
  );
  expect(request).toHaveBeenLastCalledWith(expect.any(Object), {
    type: 'setFixtureState',
    payload: { rendererId, fixtureId, fixtureState },
  });
});
