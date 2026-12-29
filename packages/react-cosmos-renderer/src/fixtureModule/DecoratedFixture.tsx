import React, { Suspense, useMemo } from 'react';
import type {
  FixtureId,
  FixtureParamValues,
  ReactDecorator,
  ReactDecoratorModule,
  ReactFixture,
} from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
import { createParamsCollector } from '../fixtureParams/createParamsCollector.js';
import { FixtureParamsSync } from '../fixtureParams/FixtureParamsSync.js';
import { warnReadOnlyParams } from '../fixtureParams/warnReadOnlyParams.js';
import { createFixtureNode } from './createFixtureNode.js';
import { decorateFixture } from './decorateFixture.js';

type Props = {
  fixtureId: FixtureId;
  fixture: ReactFixture;
  fixtureOptions: {};
  fixtureProps?: Record<string, unknown>;
  // Only provided when fixtures are rendered on the server
  fixtureParams?: FixtureParamValues;
  fixtureParamsEditable?: boolean;
  userDecoratorModules: ReactDecoratorModule[];
  globalDecorators?: ReactDecorator[];
};
export function DecoratedFixture({
  fixtureId,
  fixture,
  fixtureOptions,
  fixtureProps,
  fixtureParams,
  fixtureParamsEditable,
  userDecoratorModules,
  globalDecorators = [],
}: Props) {
  return useMemo(() => {
    const decorators = [
      ...globalDecorators,
      ...userDecoratorModules.map(m => m.default).flat(),
    ];
    const collector = fixtureParams && createParamsCollector(fixtureParams);
    if (
      collector &&
      !fixtureParamsEditable &&
      process.env.NODE_ENV === 'development'
    )
      warnReadOnlyParams(fixtureId, collector.declared);

    const fixtureNode = (
      <FixtureCapture decoratorId="root">
        {createFixtureNode(fixture, fixtureProps, collector)}
      </FixtureCapture>
    );
    if (!collector || !fixtureParamsEditable)
      return decorateFixture(fixtureNode, fixtureOptions, decorators);

    // Params are reported from inside the decorators because the fixture never
    // runs if a decorator doesn't render it. The global decorators also go
    // around the fixture to catch its errors, which can be caused by a param
    // value that the user has to be able to change.
    return decorateFixture(
      <>
        {decorateFixture(fixtureNode, fixtureOptions, globalDecorators)}
        <Suspense>
          <FixtureParamsSync
            fixtureId={fixtureId}
            declared={collector.declared}
          />
        </Suspense>
      </>,
      fixtureOptions,
      decorators
    );
  }, [
    fixture,
    fixtureId,
    fixtureOptions,
    fixtureParams,
    fixtureParamsEditable,
    fixtureProps,
    globalDecorators,
    userDecoratorModules,
  ]);
}
