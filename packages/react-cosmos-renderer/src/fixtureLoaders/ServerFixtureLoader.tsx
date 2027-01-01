// https://github.com/DefinitelyTyped/DefinitelyTyped/pull/65220
/// <reference types="react/experimental" />

import type { ReactNode } from 'react';
import React, { Suspense } from 'react';
import type {
  FixtureId,
  ReactDecorator,
  ReactFixture,
  ServerInputValues,
  UserModuleWrappers,
} from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
import { createFixtureNode } from '../fixtureModule/createFixtureNode.js';
import { FixtureModule } from '../fixtureModule/FixtureModule.js';
import { AsyncModuleLoader } from '../moduleLoaders/AsyncModuleLoader.js';
import { FixtureWithInputs } from '../serverInputs/FixtureWithInputs.js';
import { defaultRenderMessage } from './defaultRenderMessage.js';
import { FixtureLoaderConnect } from './FixtureLoaderConnect.js';

// This fixture loader is designed for React Server Components setups.
// Although server components are stateless, this fixture loader still
// communicates with the Cosmos UI through Client components via postMessage
// or WebSocket messages. The main distinction from the client fixture loader
// is that the fixture modules here are loaded on the server. This means that
// this fixture loader cannot respond directly to 'fixtureSelect' client
// requests. Instead, here the fixture is selected from the server-side HTTP
// request search params. Fixture change requests are then received on the
// client, which triggers a page reload by changing the URL's search params,
// which in turn triggers a new fixture selection on the server.
type Props = {
  moduleWrappers: UserModuleWrappers;
  globalDecorators?: ReactDecorator[];
  renderMessage?: (msg: string) => ReactNode;
  selectedFixtureId: FixtureId | null;
  fixtureProps?: Record<string, unknown>;
  // Without this, inputs declared by fixtures always have their default value
  // and aren't in the Cosmos UI
  inputValues?: ServerInputValues;
};
export function ServerFixtureLoader({
  moduleWrappers,
  globalDecorators,
  renderMessage = defaultRenderMessage,
  selectedFixtureId,
  fixtureProps,
  inputValues,
}: Props) {
  return (
    <FixtureLoaderConnect
      moduleWrappers={moduleWrappers}
      selectedFixtureId={selectedFixtureId}
      renderMessage={renderMessage}
      renderFixtureModule={fixtureId => (
        // The suspense boundary allows the rendererReady response to be sent
        // before loading the fixture modules.
        <Suspense>
          <AsyncModuleLoader
            moduleWrappers={moduleWrappers}
            fixturePath={fixtureId.path}
            renderModules={modules => (
              <FixtureModule
                {...modules}
                fixtureId={fixtureId}
                globalDecorators={globalDecorators}
                lazy={moduleWrappers.lazy}
                renderFixtureNode={fixture =>
                  isServerFunction(fixture) ? (
                    <FixtureWithInputs
                      fixture={fixture}
                      fixtureProps={fixtureProps}
                      inputValues={inputValues}
                    />
                  ) : (
                    <FixtureCapture decoratorId="root">
                      {createFixtureNode(fixture, fixtureProps)}
                    </FixtureCapture>
                  )
                }
                renderMessage={renderMessage}
              />
            )}
          />
        </Suspense>
      )}
    />
  );
}

// Fixtures with the 'use client' directive are functions too, but they can't be
// called on the server
function isServerFunction(
  fixture: ReactFixture
): fixture is (props: {}) => ReactNode {
  return typeof fixture === 'function' && !('$$typeof' in fixture);
}
