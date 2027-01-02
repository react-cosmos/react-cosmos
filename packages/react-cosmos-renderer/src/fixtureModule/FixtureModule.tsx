import type { ReactNode } from 'react';
import React, { useMemo } from 'react';
import type {
  FixtureId,
  ReactDecorator,
  ReactDecoratorModule,
  ReactFixture,
  ReactFixtureModule,
} from 'react-cosmos-core';
import {
  getFixtureFromExport,
  getFixtureItemFromExport,
  pickSerializableValues,
} from 'react-cosmos-core';
import { DecoratedFixture } from './DecoratedFixture.js';
import { FixtureProvider } from './FixtureProvider.js';

type Props = {
  fixtureModule: ReactFixtureModule;
  decoratorModules: ReactDecoratorModule[];
  globalDecorators?: ReactDecorator[];
  fixtureId: FixtureId;
  lazy: boolean;
  renderFixtureNode: (fixture: ReactFixture) => ReactNode;
  renderMessage: (msg: string) => ReactNode;
};
export function FixtureModule({
  fixtureModule,
  decoratorModules,
  globalDecorators,
  fixtureId,
  lazy,
  renderFixtureNode,
  renderMessage,
}: Props) {
  const fixtureItem = useMemo(
    () => getFixtureItemFromExport(fixtureModule.default),
    [fixtureModule.default]
  );

  const fixture = getFixtureFromExport(fixtureModule.default, fixtureId.name);

  const { options = noOptions } = fixtureModule;
  const serializableOptions = useMemo(
    () => pickSerializableValues(options),
    [options]
  );

  if (typeof fixture === 'undefined') {
    return renderMessage(`Invalid fixture name: ${fixtureId.name}`);
  }

  return (
    <FixtureProvider
      fixtureId={fixtureId}
      fixtureItem={fixtureItem}
      fixtureOptions={serializableOptions}
      lazy={lazy}
    >
      <DecoratedFixture
        fixture={fixture}
        fixtureOptions={options}
        renderFixtureNode={renderFixtureNode}
        userDecoratorModules={decoratorModules}
        globalDecorators={globalDecorators}
      />
    </FixtureProvider>
  );
}

// Keeps the same object between renders, which DecoratedFixture depends on
const noOptions = {};
