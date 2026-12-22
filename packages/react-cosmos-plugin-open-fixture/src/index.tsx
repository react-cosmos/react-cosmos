import React, { useCallback, useEffect } from 'react';
import type { FixtureId } from 'react-cosmos-core';
import type {
  CoreSpec,
  NotificationsSpec,
  RendererActionSlotProps,
  RendererCoreSpec,
} from 'react-cosmos-ui';
import type { PluginContext } from 'react-plugin';
import { createPlugin } from 'react-plugin';
import { OpenFixtureButton } from './OpenFixtureButton.js';
import type { OpenFixtureSpec } from './spec.js';

type OpenFixtureContext = PluginContext<OpenFixtureSpec>;

const { namedPlug, register } = createPlugin<OpenFixtureSpec>({
  name: 'openFixture',
});

namedPlug<RendererActionSlotProps>(
  'rendererAction',
  'openFixture',
  ({ pluginContext, slotProps }) => {
    const { getMethodsOf } = pluginContext;
    const core = getMethodsOf<CoreSpec>('core');
    const devServerOn = core.isDevServerOn();
    const onOpen = useOpen(pluginContext, slotProps.fixtureId, devServerOn);

    useEffect(() => {
      return core.registerCommands({ openFixture: onOpen });
    }, [core, onOpen]);

    if (!devServerOn) {
      return null;
    }

    return <OpenFixtureButton onClick={onOpen} />;
  }
);

export { register };

if (process.env.NODE_ENV !== 'test') register();

function useOpen(
  context: OpenFixtureContext,
  fixtureId: FixtureId,
  devServerOn: boolean
) {
  const onError = useErrorNotification(context);
  const rendererCore = context.getMethodsOf<RendererCoreSpec>('rendererCore');
  return useCallback(() => {
    if (!devServerOn)
      return onError('Static exports cannot access source files.');

    // The fixture path comes from the URL, which other websites can set when
    // they show the Cosmos UI in a frame, so only fixtures Cosmos knows about
    // are opened
    if (!Object.keys(rendererCore.getFixtures()).includes(fixtureId.path))
      return onError('Fixture not found.');

    openFile(fixtureId.path)
      .then(httpStatus => {
        switch (httpStatus) {
          case 200:
            // No need to notify when everything is OK
            return;
          case 400:
            return onError('This looks like a bug. Please let us know!');
          case 403:
            return onError(
              'Files can only be opened from the machine running Cosmos.'
            );
          case 404:
            return onError('File is missing. Weird!');
          default:
            return onError(
              'Is your code editor running? ' +
                'Otherwise set LAUNCH_EDITOR to its command (e.g. code) when starting Cosmos.'
            );
        }
      })
      .catch(() => onError('Is the Cosmos server running?'));
  }, [fixtureId.path, onError, devServerOn, rendererCore]);
}

function useErrorNotification(context: OpenFixtureContext) {
  const { getMethodsOf } = context;
  const notifications = getMethodsOf<NotificationsSpec>('notifications');
  const { pushTimedNotification } = notifications;
  return useCallback(
    (info: string) =>
      pushTimedNotification({
        id: 'edit-fixture',
        type: 'error',
        title: 'Failed to open fixture',
        info,
      }),
    [pushTimedNotification]
  );
}

async function openFile(filePath: string) {
  const { status } = await fetch('/_open', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filePath }),
    credentials: 'same-origin',
  });
  return status;
}
