'use client';
import type { ReactNode } from 'react';
import React, { useContext } from 'react';
import type {
  FixtureModules,
  ReactDecorator,
  ReactFixture,
  UserModuleWrappers,
} from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
import { createFixtureNode } from '../fixtureModule/createFixtureNode.js';
import { FixtureModule } from '../fixtureModule/FixtureModule.js';
import { LazyModuleLoader } from '../moduleLoaders/LazyModuleLoader.js';
import { StaticModuleLoader } from '../moduleLoaders/StaticModuleLoader.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';
import { defaultRenderMessage } from './defaultRenderMessage.js';
import { FixtureLoaderConnect } from './FixtureLoaderConnect.js';

type Props = {
  moduleWrappers: UserModuleWrappers;
  globalDecorators?: ReactDecorator[];
  renderMessage?: (msg: string) => ReactNode;
};
export function ClientFixtureLoader({
  moduleWrappers,
  globalDecorators,
  renderMessage = defaultRenderMessage,
}: Props) {
  const { selectedFixture } = useContext(RendererContext);
  return (
    <FixtureLoaderConnect
      moduleWrappers={moduleWrappers}
      selectedFixtureId={selectedFixture && selectedFixture.fixtureId}
      renderMessage={renderMessage}
      renderFixtureModule={fixtureId => {
        function renderModules(modules: FixtureModules) {
          return (
            <FixtureModule
              {...modules}
              fixtureId={fixtureId}
              globalDecorators={globalDecorators}
              lazy={moduleWrappers.lazy}
              renderFixtureNode={renderFixtureNode}
              renderMessage={renderMessage}
            />
          );
        }

        return moduleWrappers.lazy ? (
          <LazyModuleLoader
            fixtureWrapper={moduleWrappers.fixtures[fixtureId.path]}
            decorators={moduleWrappers.decorators}
            fixturePath={fixtureId.path}
            renderModules={renderModules}
          />
        ) : (
          <StaticModuleLoader
            fixtureWrapper={moduleWrappers.fixtures[fixtureId.path]}
            decorators={moduleWrappers.decorators}
            fixturePath={fixtureId.path}
            renderModules={renderModules}
          />
        );
      }}
    />
  );
}

// Defined once, because a new function would render the fixture again every
// time the loader renders
function renderFixtureNode(fixture: ReactFixture) {
  return (
    <FixtureCapture decoratorId="root">
      {createFixtureNode(fixture)}
    </FixtureCapture>
  );
}
