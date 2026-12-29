import React from 'react';
import type {
  FixtureId,
  ServerInputValues,
  FixtureState,
  ReactDecorator,
  ReactDecoratorModule,
  ReactFixtureModule,
} from 'react-cosmos-core';
import {
  getFixtureFromExport,
  getFixtureItemFromExport,
  pickSerializableValues,
  stringifyFixtureId,
} from 'react-cosmos-core';
import { ServerInputsRequester } from '../serverInputs/ServerInputsRequester.js';
import { DecoratedFixture } from './DecoratedFixture.js';
import { FixtureProvider } from './FixtureProvider.js';

type Props = {
  fixtureModule: ReactFixtureModule;
  decoratorModules: ReactDecoratorModule[];
  globalDecorators?: ReactDecorator[];
  fixtureId: FixtureId;
  initialFixtureState?: FixtureState;
  fixtureProps?: Record<string, unknown>;
  inputValues?: ServerInputValues;
  renderKey: number;
  lazy: boolean;
  renderMessage: (msg: string) => React.ReactNode;
};
export function FixtureModule({
  fixtureModule,
  decoratorModules,
  globalDecorators,
  fixtureId,
  initialFixtureState,
  fixtureProps,
  inputValues,
  renderKey,
  lazy,
  renderMessage,
}: Props) {
  const fixtureItem = React.useMemo(
    () => getFixtureItemFromExport(fixtureModule.default),
    [fixtureModule.default]
  );

  const fixtureKey = React.useMemo(
    () => `${stringifyFixtureId(fixtureId)}-${renderKey}`,
    [fixtureId, renderKey]
  );

  const fixture = getFixtureFromExport(fixtureModule.default, fixtureId.name);

  const { options = {} } = fixtureModule;
  const serializableOptions = React.useMemo(
    () => pickSerializableValues(options),
    [options]
  );

  if (typeof fixture === 'undefined') {
    return renderMessage(`Invalid fixture name: ${fixtureId.name}`);
  }

  return (
    <FixtureProvider
      key={fixtureKey}
      fixtureId={fixtureId}
      initialFixtureState={initialFixtureState}
      fixtureItem={fixtureItem}
      fixtureOptions={serializableOptions}
      lazy={lazy}
    >
      {inputValues && <ServerInputsRequester />}
      <DecoratedFixture
        fixture={fixture}
        fixtureOptions={options}
        fixtureProps={fixtureProps}
        inputValues={inputValues}
        userDecoratorModules={decoratorModules}
        globalDecorators={globalDecorators}
      />
    </FixtureProvider>
  );
}
