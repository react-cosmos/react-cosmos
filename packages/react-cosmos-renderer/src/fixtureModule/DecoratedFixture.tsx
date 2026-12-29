import React, { useMemo } from 'react';
import type {
  ServerInputValues,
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
  inputValues?: ServerInputValues;
  userDecoratorModules: ReactDecoratorModule[];
  globalDecorators?: ReactDecorator[];
};
export function DecoratedFixture({
  fixture,
  fixtureOptions,
  fixtureProps,
  inputValues,
  userDecoratorModules,
  globalDecorators = [],
}: Props) {
  return useMemo(() => {
    const decorators = [
      ...globalDecorators,
      ...userDecoratorModules.map(m => m.default).flat(),
    ];
    return decorateFixture(
      inputValues ? (
        <ServerFixture
          fixture={fixture}
          fixtureProps={fixtureProps}
          inputValues={inputValues}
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
    inputValues,
    globalDecorators,
    userDecoratorModules,
  ]);
}
