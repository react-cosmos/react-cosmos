import { waitFor } from '@testing-library/dom';
import type { FixtureId, ServerInputsFixtureState } from 'react-cosmos-core';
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

function createInputs(
  currency: string,
  year: number
): ServerInputsFixtureState {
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

const serverInputs = createInputs('USD', 2025);
const sharedInputs = { currency: serverInputs.currency };

async function load() {
  mockCore();
  mockRouter({ getSelectedFixtureId: () => fixtureId });
  mockNotifications();
  loadPlugins();

  const { request } = onRendererCore();
  mockRendererReady(rendererId, fixtureId);
  getRendererCoreMethods().receiveResponse({
    type: 'fixtureStateChange',
    payload: { rendererId, fixtureId, fixtureState: { serverInputs } },
  });
  await waitFor(() =>
    expect(getRendererCoreMethods().getAllFixtureState()).toEqual({
      serverInputs,
    })
  );
  return request;
}

function selectRequest(id: FixtureId, fixtureState: {}) {
  return {
    type: 'selectFixture',
    payload: { rendererId, fixtureId: id, fixtureState },
  };
}

it('carries over shared inputs to the next fixture', async () => {
  const request = await load();
  getRouterContext().emit('fixtureSelect', nextFixtureId);
  await waitFor(() =>
    expect(request).toHaveBeenLastCalledWith(
      expect.any(Object),
      selectRequest(nextFixtureId, { serverInputs: sharedInputs })
    )
  );
  expect(getRendererCoreMethods().getAllFixtureState()).toEqual({});
});

it('remembers shared inputs when no fixture is selected', async () => {
  const request = await load();
  getRouterContext().emit('fixtureUnselect');
  getRouterContext().emit('fixtureSelect', nextFixtureId);
  await waitFor(() =>
    expect(request).toHaveBeenLastCalledWith(
      expect.any(Object),
      selectRequest(nextFixtureId, { serverInputs: sharedInputs })
    )
  );
});

it('remembers shared inputs when the renderer reloads', async () => {
  const request = await load();
  mockRendererReady(rendererId);
  await waitFor(() =>
    expect(request).toHaveBeenLastCalledWith(
      expect.any(Object),
      selectRequest(fixtureId, { serverInputs: sharedInputs })
    )
  );
});

it('keeps shared inputs when reselecting the fixture', async () => {
  const request = await load();
  getRouterContext().emit('fixtureReselect', fixtureId);
  await waitFor(() =>
    expect(request).toHaveBeenLastCalledWith(
      expect.any(Object),
      selectRequest(fixtureId, { serverInputs: sharedInputs })
    )
  );
});
