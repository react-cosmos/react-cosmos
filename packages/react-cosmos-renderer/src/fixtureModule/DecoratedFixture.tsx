import React, { useMemo } from 'react';
import type {
  FixtureId,
  FixtureParamValues,
  ReactDecorator,
  ReactDecoratorModule,
  ReactFixture,
} from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
import { createFixtureParams } from '../fixtureParams/createFixtureParams.js';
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
    const collector = fixtureParams && createFixtureParams(fixtureParams);
    if (
      collector &&
      !fixtureParamsEditable &&
      process.env.NODE_ENV === 'development'
    )
      warnReadOnlyParams(fixtureId, collector.declared);

    return (
      <>
        {decorateFixture(
          <FixtureCapture decoratorId="root">
            {createFixtureNode(fixture, fixtureProps, collector)}
          </FixtureCapture>,
          fixtureOptions,
          decorators
        )}
        {collector && fixtureParamsEditable && (
          <FixtureParamsSync
            fixtureId={fixtureId}
            declared={collector.declared}
          />
        )}
      </>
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
