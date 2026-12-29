import React, { useMemo } from 'react';
import type {
  FixtureId,
  FixtureParamValues,
  ReactDecorator,
  ReactDecoratorModule,
  ReactFixture,
} from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
import { createParamsCollector } from '../fixtureParams/createParamsCollector.js';
import { FixtureParamsProvider } from '../fixtureParams/FixtureParamsProvider.js';
import { FixtureParamsSync } from '../fixtureParams/FixtureParamsSync.js';
import { createFixtureNode } from './createFixtureNode.js';
import { decorateFixture } from './decorateFixture.js';

type Props = {
  fixtureId: FixtureId;
  fixture: ReactFixture;
  fixtureOptions: {};
  fixtureProps?: Record<string, unknown>;
  // Only provided when fixtures are rendered on the server
  fixtureParams?: FixtureParamValues;
  userDecoratorModules: ReactDecoratorModule[];
  globalDecorators?: ReactDecorator[];
};
export function DecoratedFixture({
  fixtureId,
  fixture,
  fixtureOptions,
  fixtureProps,
  fixtureParams,
  userDecoratorModules,
  globalDecorators = [],
}: Props) {
  return useMemo(() => {
    const decorators = [
      ...globalDecorators,
      ...userDecoratorModules.map(m => m.default).flat(),
    ];
    const collector = fixtureParams && createParamsCollector(fixtureParams);

    const fixtureNode = (
      <FixtureCapture decoratorId="root">
        {createFixtureNode(fixture, fixtureProps, collector)}
      </FixtureCapture>
    );
    return decorateFixture(
      collector ? (
        // Params are reported from inside the decorators because the fixture
        // never runs if a decorator doesn't render it
        <FixtureParamsProvider
          fixtureId={fixtureId}
          fixtureParams={collector.values}
          declared={collector.declared}
        >
          <FixtureParamsSync
            fixtureId={fixtureId}
            declared={collector.declared}
          >
            {fixtureNode}
          </FixtureParamsSync>
        </FixtureParamsProvider>
      ) : (
        fixtureNode
      ),
      fixtureOptions,
      decorators
    );
  }, [
    fixture,
    fixtureId,
    fixtureOptions,
    fixtureParams,
    fixtureProps,
    globalDecorators,
    userDecoratorModules,
  ]);
}
