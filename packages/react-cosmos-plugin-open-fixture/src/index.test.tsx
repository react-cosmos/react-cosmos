// @vitest-environment jsdom
import { waitFor } from '@testing-library/dom';
import type { RenderResult } from '@testing-library/react';
import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import type { FixtureList } from 'react-cosmos-core';
import type { Commands } from 'react-cosmos-ui';
import { RendererActionSlot } from 'react-cosmos-ui';
import {
  mockCore,
  mockNotifications,
  mockRendererCore,
} from 'react-cosmos-ui/pluginMocks.js';
import { mockFetch } from 'react-cosmos/vitest.js';
import { loadPlugins, resetPlugins } from 'react-plugin';
import { register } from './index.js';

beforeEach(register);

afterEach(resetPlugins);

const fixtureId = { path: 'foo.js' };

async function loadTestPlugins(
  fixtures: FixtureList = { 'foo.js': { type: 'single' } }
) {
  mockRendererCore({ getFixtures: () => fixtures });
  loadPlugins();
  return render(
    <RendererActionSlot slotProps={{ fixtureId }} plugOrder={[]} />
  );
}

function clickButton({ getByTitle }: RenderResult) {
  const editBtn = getByTitle(/open fixture source/i);
  fireEvent.click(editBtn);
}

it(`doesn't render button when dev server is off`, async () => {
  mockCore({ isDevServerOn: () => false });
  mockNotifications();

  const { queryByTitle } = await loadTestPlugins();
  expect(queryByTitle(/open fixture source/i)).toBeNull();
});

it(`shows error notification when dev server is off`, async () => {
  let registeredCommands: Commands = {};
  mockCore({
    isDevServerOn: () => false,
    registerCommands: (context, commands) => {
      registeredCommands = commands;
      return () => {
        registeredCommands = {};
      };
    },
  });
  const { pushTimedNotification } = mockNotifications();

  await loadTestPlugins();
  registeredCommands.openFixture();

  await waitFor(() =>
    expect(pushTimedNotification).toBeCalledWith(expect.any(Object), {
      id: expect.any(String),
      type: 'error',
      title: 'Failed to open fixture',
      info: 'Static exports cannot access source files.',
    })
  );
});

it('renders button', async () => {
  mockCore({ isDevServerOn: () => true });
  mockNotifications();

  const { getByTitle } = await loadTestPlugins();
  getByTitle(/open fixture source/i);
});

it('calls server endpoint on button click', async () => {
  await mockFetch(200, async fetchMock => {
    mockCore({ isDevServerOn: () => true });
    mockNotifications();

    const renderer = await loadTestPlugins();
    clickButton(renderer);

    expect(fetchMock).toBeCalledWith('/_open', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath: fixtureId.path }),
      credentials: 'same-origin',
    });
  });
});

it(`doesn't open fixture missing from fixture list`, async () => {
  // E.g. a fixture path set in the URL by a website that frames the Cosmos UI
  await mockFetch(200, async fetchMock => {
    mockCore({ isDevServerOn: () => true });
    const { pushTimedNotification } = mockNotifications();

    const renderer = await loadTestPlugins({});
    clickButton(renderer);

    await waitFor(() =>
      expect(pushTimedNotification).toBeCalledWith(expect.any(Object), {
        id: expect.any(String),
        type: 'error',
        title: 'Failed to open fixture',
        info: 'Fixture not found.',
      })
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

it('shows 400 error notification', async () => {
  await mockFetch(400, async () => {
    mockCore({ isDevServerOn: () => true });
    const { pushTimedNotification } = mockNotifications();

    const renderer = await loadTestPlugins();
    clickButton(renderer);

    await waitFor(() =>
      expect(pushTimedNotification).toBeCalledWith(expect.any(Object), {
        id: expect.any(String),
        type: 'error',
        title: 'Failed to open fixture',
        info: 'This looks like a bug. Please let us know!',
      })
    );
  });
});

it('shows 403 error notification', async () => {
  await mockFetch(403, async () => {
    mockCore({ isDevServerOn: () => true });
    const { pushTimedNotification } = mockNotifications();

    const renderer = await loadTestPlugins();
    clickButton(renderer);

    await waitFor(() =>
      expect(pushTimedNotification).toBeCalledWith(expect.any(Object), {
        id: expect.any(String),
        type: 'error',
        title: 'Failed to open fixture',
        info: 'Files can only be opened from the machine running Cosmos.',
      })
    );
  });
});

it('shows 404 error notification', async () => {
  await mockFetch(404, async () => {
    mockCore({ isDevServerOn: () => true });
    const { pushTimedNotification } = mockNotifications();

    const renderer = await loadTestPlugins();
    clickButton(renderer);

    await waitFor(() =>
      expect(pushTimedNotification).toBeCalledWith(expect.any(Object), {
        id: expect.any(String),
        type: 'error',
        title: 'Failed to open fixture',
        info: 'File is missing. Weird!',
      })
    );
  });
});

it('shows 500 error notification', async () => {
  await mockFetch(500, async () => {
    mockCore({ isDevServerOn: () => true });
    const { pushTimedNotification } = mockNotifications();

    const renderer = await loadTestPlugins();
    clickButton(renderer);

    await waitFor(() =>
      expect(pushTimedNotification).toBeCalledWith(expect.any(Object), {
        id: expect.any(String),
        type: 'error',
        title: 'Failed to open fixture',
        info: expect.stringContaining('set LAUNCH_EDITOR'),
      })
    );
  });
});
