import { render } from '@testing-library/react';
import React from 'react';
import { RendererProvider } from '../rendererConnect/RendererProvider.js';
import { createTestRendererConnect } from '../testHelpers/createTestRendererConnect.js';
import { RendererSync } from './RendererSync.js';

const rendererId = 'renderer';
const fixtureId = { path: 'one.js' };
const fixtureParams = { year: 2025 };

function load(locked: boolean) {
  const { rendererConnect, postRendererRequest } = createTestRendererConnect({
    onRendererResponse: () => {},
  });
  const selectFixture = vi.fn();
  const setFixtureParams = vi.fn();
  render(
    <RendererProvider
      rendererId={rendererId}
      rendererConnect={rendererConnect}
      locked={locked}
      selectedFixture={{ fixtureId, initialFixtureState: {}, renderKey: 0 }}
      selectFixture={selectFixture}
      setFixtureParams={setFixtureParams}
      unselectFixture={() => {}}
      reloadRenderer={() => {}}
    >
      <RendererSync fixtures={{}}>{null}</RendererSync>
    </RendererProvider>
  );
  return { postRendererRequest, selectFixture, setFixtureParams };
}

it('selects a fixture with params', async () => {
  const { postRendererRequest, selectFixture } = load(false);
  await postRendererRequest({
    type: 'selectFixture',
    payload: { rendererId, fixtureId, fixtureState: {}, fixtureParams },
  });
  expect(selectFixture).toHaveBeenCalledWith(fixtureId, {}, fixtureParams);
});

it('only sets params of the selected fixture, also when locked', async () => {
  const { postRendererRequest, setFixtureParams } = load(true);
  await postRendererRequest({
    type: 'setFixtureParams',
    payload: { rendererId, fixtureId: { path: 'two.js' }, fixtureParams },
  });
  expect(setFixtureParams).not.toHaveBeenCalled();
  await postRendererRequest({
    type: 'setFixtureParams',
    payload: { rendererId, fixtureId, fixtureParams },
  });
  expect(setFixtureParams).toHaveBeenCalledWith(fixtureParams);
});
