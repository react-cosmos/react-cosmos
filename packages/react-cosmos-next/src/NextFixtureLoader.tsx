import type { CSSProperties } from 'react';
import React, { Suspense, useMemo } from 'react';
import type {
  DecoratorProps,
  FixtureId,
  RendererConfig,
  UserModuleWrappers,
} from 'react-cosmos-core';
import { decodeRendererUrlFixture } from 'react-cosmos-core';
import { ServerFixtureLoader } from 'react-cosmos-renderer';
import { parseInputsParam } from './inputsParam.js';
import { NextErrorCatch } from './NextErrorCatch.js';
import { NextRendererProvider } from './NextRendererProvider.js';
import type { NextCosmosParams } from './nextTypes.js';
import { ServerInputsRequester } from './ServerInputsRequester.js';

type Props = {
  rendererConfig: RendererConfig;
  moduleWrappers: UserModuleWrappers;
  params: NextCosmosParams;
  // Missing when the page doesn't read them
  searchParams?: { [key: string]: string | string[] | undefined };
};
export function NextFixtureLoader({
  rendererConfig,
  moduleWrappers,
  params,
  searchParams,
}: Props) {
  const fixtureId = getFixtureIdFromPageParams(params);
  const fixtureProps = useMemo(
    () => ({ searchParams: searchParams ?? {} }),
    [searchParams]
  );

  return (
    <Suspense>
      <NextRendererProvider
        rendererConfig={rendererConfig}
        selectedFixtureId={fixtureId}
      >
        <ServerFixtureLoader
          moduleWrappers={moduleWrappers}
          globalDecorators={globalDecorators}
          renderMessage={renderMessage}
          selectedFixtureId={fixtureId}
          fixtureProps={fixtureProps}
          inputValues={searchParams && parseInputsParam(searchParams.inputs)}
        />
      </NextRendererProvider>
    </Suspense>
  );
}

// Inputs are requested from outside the error boundary, so that changing one can
// fix a fixture that failed.
// Fixture options aren't passed down because they might not be serializable.
function NextDecorator({ children }: DecoratorProps) {
  return (
    <>
      <ServerInputsRequester />
      <NextErrorCatch options={{}}>{children}</NextErrorCatch>
    </>
  );
}

const globalDecorators = [NextDecorator];

function getFixtureIdFromPageParams(
  params: NextCosmosParams
): FixtureId | null {
  return params.fixture && params.fixture !== 'index'
    ? decodeRendererUrlFixture(decodeURIComponent(params.fixture))
    : null;
}

const containerStyle: CSSProperties = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, Ubuntu, "Helvetica Neue", Helvetica, sans-serif',
  fontSize: 14,
};

function renderMessage(msg: string) {
  return <div style={containerStyle}>{msg}</div>;
}
