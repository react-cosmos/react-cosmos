import React, { useMemo } from 'react';
import type {
  FixtureParamValues,
  ReactDecorator,
  ReactDecoratorModule,
  ReactFixture,
} from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
import { createFixtureNode } from './createFixtureNode.js';
import { decorateFixture } from './decorateFixture.js';
import { ServerFixture } from './ServerFixture.js';

type Props = {
  fixture: ReactFixture;
  fixtureOptions: {};
  fixtureProps?: Record<string, unknown>;
  // Only provided when fixtures are rendered on the server
  fixtureParams?: FixtureParamValues;
  userDecoratorModules: ReactDecoratorModule[];
  globalDecorators?: ReactDecorator[];
};
export function DecoratedFixture({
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
    return decorateFixture(
      fixtureParams ? (
        <ServerFixture
          fixture={fixture}
          fixtureProps={fixtureProps}
          fixtureParams={fixtureParams}
        />
      ) : (
        <FixtureCapture decoratorId="root">
          {createFixtureNode(fixture, fixtureProps)}
        </FixtureCapture>
      ),
      fixtureOptions,
      decorators
    );
  }, [
    fixture,
    fixtureOptions,
    fixtureProps,
    fixtureParams,
    globalDecorators,
    userDecoratorModules,
  ]);
}
