import { setTimeout } from 'node:timers/promises';
import { waitFor } from '@testing-library/dom';
import type {
  FixtureId,
  FixtureParamsState,
  FixtureParamValues,
} from 'react-cosmos-core';
import { loadPlugins, resetPlugins } from 'react-plugin';
import {
  getRendererCoreMethods,
  getRouterMethods,
  mockCore,
  mockNotifications,
  onRendererCore,
} from '../../../testHelpers/pluginMocks.js';
import {
  getUrlParams,
  popUrlParams,
  pushUrlParams,
  resetUrlParams,
} from '../../../testHelpers/urlParams.js';
import { register as registerRouter } from '../../Router/index.js';
import { register } from '../index.js';
import { mockRendererReady } from '../testHelpers/index.js';

beforeEach(() => {
  register();
  registerRouter();
});

afterEach(() => {
  resetPlugins();
  resetUrlParams();
});

const fixtureId: FixtureId = { path: 'ein.js' };

function select(options: string[], currentValue = options[0]) {
  return {
    type: 'select' as const,
    options,
    defaultValue: options[0],
    currentValue,
  };
}

const currency = select(['EUR', 'USD']);

function mockParams(
  declaredParams: FixtureParamsState,
  rendererId = 'primary',
  id = fixtureId
) {
  getRendererCoreMethods().receiveResponse({
    type: 'declaredParamsChange',
    payload: { rendererId, fixtureId: id, declaredParams },
  });
}

function setCurrency(value: string) {
  getRendererCoreMethods().setFixtureParams({ currency: value });
}

function load(fixtureParams?: FixtureParamValues) {
  pushUrlParams({
    fixture: JSON.stringify(fixtureId),
    ...(fixtureParams && { fixtureParams: JSON.stringify(fixtureParams) }),
  });
  mockCore();
  mockNotifications();
  const { request } = onRendererCore();
  loadPlugins();
  mockRendererReady('primary', fixtureId);
  mockRendererReady('secondary', fixtureId);
  return request;
}

const getParams = () => getRendererCoreMethods().getDeclaredParams();

it('posts changed values to all renderers', async () => {
  const request = load();
  mockParams({ currency });
  await waitFor(() => expect(getParams()).toEqual({ currency }));

  setCurrency('USD');
  await waitFor(() =>
    expect(getParams()).toEqual({ currency: select(['EUR', 'USD'], 'USD') })
  );
  for (const rendererId of ['primary', 'secondary'])
    await waitFor(() =>
      expect(request).toBeCalledWith(expect.any(Object), {
        type: 'setFixtureParams',
        payload: { rendererId, fixtureId, fixtureParams: { currency: 'USD' } },
      })
    );
});

it('keeps values for params that support them', async () => {
  load();
  mockParams({ currency });
  await waitFor(() => expect(getParams()).toEqual({ currency }));
  setCurrency('USD');

  const other = select(['RON', 'GBP']);
  mockParams({ currency: other });
  await waitFor(() => expect(getParams()).toEqual({ currency: other }));

  mockParams({ currency });
  await waitFor(() =>
    expect(getParams()).toEqual({ currency: select(['EUR', 'USD'], 'USD') })
  );
});

it('forgets values reset to their default', async () => {
  load();
  mockParams({ currency });
  await waitFor(() => expect(getParams()).toEqual({ currency }));
  setCurrency('USD');
  const values = () => getRendererCoreMethods().getFixtureParams();
  await waitFor(() => expect(values()).toEqual({ currency: 'USD' }));
  setCurrency('EUR');
  await waitFor(() => expect(values()).toEqual({}));
});

it('ignores other renderers and fixtures', async () => {
  load();
  mockParams({ a: currency });
  await waitFor(() => expect(getParams()).toEqual({ a: currency }));
  mockParams({ b: currency }, 'secondary');
  mockParams({ c: currency }, 'primary', { path: 'zwei.js' });
  await setTimeout(50);
  expect(getParams()).toEqual({ a: currency });
});

it('only carries over shared values', async () => {
  const request = load();
  const shared = { ...currency, shared: true };
  mockParams({ currency: shared, other: currency });
  await waitFor(() => expect(getParams()).toHaveProperty('other'));
  getRendererCoreMethods().setFixtureParams({ currency: 'USD', other: 'USD' });
  const values = () => getRendererCoreMethods().getFixtureParams();
  await waitFor(() =>
    expect(values()).toEqual({ currency: 'USD', other: 'USD' })
  );

  getRouterMethods().selectFixture({ path: 'zwei.js' });
  await waitFor(() => expect(values()).toEqual({ currency: 'USD' }));
  expect(getParams()).toEqual({});
  expect(request).toHaveBeenCalledWith(expect.any(Object), {
    type: 'selectFixture',
    payload: {
      rendererId: 'primary',
      fixtureId: { path: 'zwei.js' },
      fixtureState: {},
      fixtureParams: { currency: 'USD' },
    },
  });
});

it('applies updates requested by fixtures', async () => {
  load();
  mockParams({ currency });
  await waitFor(() => expect(getParams()).toEqual({ currency }));
  const update = (fixtureParams: FixtureParamValues) =>
    getRendererCoreMethods().receiveResponse({
      type: 'updateFixtureParams',
      payload: { rendererId: 'secondary', fixtureId, fixtureParams },
    });
  const values = () => getRendererCoreMethods().getFixtureParams();

  update({ currency: 'USD', unknown: 'x' });
  await waitFor(() => expect(values()).toEqual({ currency: 'USD' }));
  update({ currency: 'invalid' });
  await setTimeout(50);
  expect(values()).toEqual({ currency: 'USD' });
  update({ currency: 'EUR' });
  await waitFor(() => expect(values()).toEqual({}));
});

it('resets declared params when reselecting the fixture', async () => {
  const request = load();
  const shared = { ...currency, shared: true };
  const values = () => getRendererCoreMethods().getFixtureParams();

  mockParams({ elsewhere: shared });
  await waitFor(() => expect(getParams()).toHaveProperty('elsewhere'));
  getRendererCoreMethods().setFixtureParams({ elsewhere: 'USD' });
  mockParams({ currency: shared, other: currency });
  await waitFor(() => expect(getParams()).toHaveProperty('other'));
  getRendererCoreMethods().setFixtureParams({ currency: 'USD', other: 'USD' });
  await waitFor(() => expect(Object.keys(values())).toHaveLength(3));

  getRouterMethods().selectFixture(fixtureId);
  await waitFor(() => expect(values()).toEqual({}));
  expect(getUrlParams()).toEqual({ fixture: JSON.stringify(fixtureId) });
  expect(request).toHaveBeenCalledWith(
    expect.any(Object),
    expect.objectContaining({ type: 'selectFixture' })
  );
  // Locked renderers ignore selectFixture
  expect(request).toHaveBeenLastCalledWith(expect.any(Object), {
    type: 'setFixtureParams',
    payload: { rendererId: 'secondary', fixtureId, fixtureParams: {} },
  });

  getRouterMethods().selectFixture({ path: 'zwei.js' });
  await waitFor(() => expect(values()).toEqual({ elsewhere: 'USD' }));
});

it('stores values in the URL without adding history entries', async () => {
  load();
  mockParams({ currency });
  await waitFor(() => expect(getParams()).toEqual({ currency }));
  const { length } = history;
  setCurrency('USD');
  await waitFor(() =>
    expect(getUrlParams()).toEqual({
      fixture: JSON.stringify(fixtureId),
      fixtureParams: JSON.stringify({ currency: 'USD' }),
    })
  );
  expect(history).toHaveLength(length);
});

it('restores and shares values from the URL', async () => {
  const request = load({ currency: 'USD' });
  await waitFor(() =>
    expect(request).toBeCalledWith(expect.any(Object), {
      type: 'setFixtureParams',
      payload: {
        rendererId: 'primary',
        fixtureId,
        fixtureParams: { currency: 'USD' },
      },
    })
  );
  mockParams({ currency: { ...currency, shared: true } });
  await waitFor(() =>
    expect(getParams().currency).toHaveProperty('currentValue', 'USD')
  );
  getRouterMethods().selectFixture({ path: 'zwei.js' });
  await waitFor(() =>
    expect(getUrlParams()).toEqual({
      fixture: JSON.stringify({ path: 'zwei.js' }),
      fixtureParams: JSON.stringify({ currency: 'USD' }),
    })
  );
});

it('posts default values to a renderer that has other values', async () => {
  const request = load();
  await waitFor(() =>
    expect(request).toBeCalledWith(expect.any(Object), {
      type: 'setFixtureParams',
      payload: { rendererId: 'primary', fixtureId, fixtureParams: {} },
    })
  );
});

it('keeps the values of renderers when no fixture is selected', async () => {
  mockCore();
  mockNotifications();
  const { request } = onRendererCore();
  loadPlugins();
  mockRendererReady('primary', fixtureId);
  await setTimeout(50);
  expect(request).not.toHaveBeenCalled();
});

it('posts values when navigating through the browser history', async () => {
  const request = load();
  popUrlParams({
    fixture: JSON.stringify(fixtureId),
    fixtureParams: JSON.stringify({ currency: 'USD' }),
  });
  await waitFor(() =>
    expect(request).toHaveBeenLastCalledWith(
      expect.any(Object),
      expect.objectContaining({
        type: 'setFixtureParams',
        payload: expect.objectContaining({
          fixtureParams: { currency: 'USD' },
        }),
      })
    )
  );
});
