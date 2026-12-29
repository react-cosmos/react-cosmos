import { waitFor } from '@testing-library/dom';
import { loadPlugins, resetPlugins } from 'react-plugin';
import {
  getRendererCoreMethods,
  mockCore,
  mockNotifications,
  mockRouter,
  onRendererCore,
} from '../../../../testHelpers/pluginMocks.js';
import { register } from '../../index.js';
import {
  mockFixtureStateChange,
  mockRendererReady,
} from '../../testHelpers/index.js';

beforeEach(register);
afterEach(resetPlugins);

const fixtureId = { path: 'zwei.js' };
const fixtureState = { props: [] };

function mockFixtureLoaded(rendererId: string) {
  getRendererCoreMethods().receiveResponse({
    type: 'fixtureLoaded',
    payload: { rendererId, fixture: { type: 'single' }, fixtureOptions: {} },
  });
}

function setup() {
  mockCore();
  mockRouter({ getSelectedFixtureId: () => fixtureId });
  mockNotifications();
  const { request } = onRendererCore();
  loadPlugins();
  mockRendererReady('mockRendererId1');
  mockFixtureStateChange('mockRendererId1', fixtureId, fixtureState);
  return request;
}

it('sends fixture state to secondary renderer that loads fixture', async () => {
  const request = setup();
  mockFixtureLoaded('mockRendererId2');
  await waitFor(() =>
    expect(request).toHaveBeenLastCalledWith(expect.any(Object), {
      type: 'setFixtureState',
      payload: { rendererId: 'mockRendererId2', fixtureId, fixtureState },
    })
  );
});

it('sends fixture state to secondary renderer with same selected fixture', async () => {
  const request = setup();
  mockRendererReady('mockRendererId2', fixtureId);
  await waitFor(() =>
    expect(request).toHaveBeenLastCalledWith(expect.any(Object), {
      type: 'setFixtureState',
      payload: { rendererId: 'mockRendererId2', fixtureId, fixtureState },
    })
  );
});

it('does not send fixture state to primary renderer that loads fixture', async () => {
  const request = setup();
  mockFixtureLoaded('mockRendererId1');
  expect(request).not.toHaveBeenCalledWith(expect.any(Object), {
    type: 'setFixtureState',
    payload: expect.objectContaining({ rendererId: 'mockRendererId1' }),
  });
});
