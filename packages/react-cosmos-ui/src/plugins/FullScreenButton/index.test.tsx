import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import { loadPlugins, resetPlugins } from 'react-plugin';
import { RendererActionSlot } from '../../slots/RendererActionSlot.js';
import { mockCore, mockRendererCore } from '../../testHelpers/pluginMocks.js';
import { mockWindowOpen } from '../../testHelpers/windowOpenMock.js';
import { register } from './index.js';

beforeEach(register);

afterEach(resetPlugins);

const fixtureId = { path: 'foo.js' };

function loadTestPlugins() {
  loadPlugins();
  return render(
    <RendererActionSlot slotProps={{ fixtureId }} plugOrder={[]} />
  );
}

it('renders fullscreen button', async () => {
  mockCore();
  mockRendererCore({
    getRendererUrl: () => `/_renderer.html`,
    getFixtureState: (context, name) =>
      name === 'serverInputs' && {
        year: { type: 'number', defaultValue: 2026, currentValue: 2025 },
        month: { type: 'number', defaultValue: 1, currentValue: 1 },
      },
  });
  const windowOpenMock = mockWindowOpen();

  const { getByTitle } = loadTestPlugins();
  fireEvent.click(getByTitle(/go fullscreen/i));

  const stringifiedFixtureId = encodeURIComponent(JSON.stringify(fixtureId));
  expect(windowOpenMock.value).toBeCalledWith(
    `/_renderer.html?fixtureId=${stringifiedFixtureId}&inputs=%7B%22year%22%3A2025%7D&locked=true`,
    '_blank',
    'noopener=true'
  );

  windowOpenMock.unmock();
});

it('does not render fullscreen button without renderer URL', async () => {
  mockCore();
  mockRendererCore({ getRendererUrl: () => null });

  const { queryByTitle } = loadTestPlugins();
  expect(queryByTitle(/go fullscreen/i)).toBeNull();
});
