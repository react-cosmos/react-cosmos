import React, { Suspense, useMemo } from 'react';
import type {
  DecoratorProps,
  FixtureId,
  RendererConfig,
  UserModuleWrappers,
} from 'react-cosmos-core';
import {
  decodeRendererUrlFixture,
  parseFixtureParams,
} from 'react-cosmos-core';
import { ServerFixtureLoader } from 'react-cosmos-renderer';
import { NextErrorCatch } from './NextErrorCatch.js';
import { NextRendererProvider } from './NextRendererProvider.js';
import type { NextCosmosParams } from './nextTypes.js';

type Props = {
  rendererConfig: RendererConfig;
  moduleWrappers: UserModuleWrappers;
  params: NextCosmosParams;
  searchParams: { [key: string]: string | string[] | undefined };
  readSearchParams?: boolean;
};
export function NextFixtureLoader({
  rendererConfig,
  moduleWrappers,
  params,
  searchParams,
  readSearchParams,
}: Props) {
  const fixtureId = getFixtureIdFromPageParams(params);
  const fixtureProps = useMemo(() => ({ searchParams }), [searchParams]);

  const selectedFixture = fixtureId && {
    fixtureId,
    initialFixtureState: {},
    // This fixture loader is meant to work with Next.js build-time static
    // generation. Its props will be driven by finite URL segment params and not
    // query strings, which are inherently dynamic. This means we can't receive
    // an incrementing renderKey here. Instead, we'll rely solely on the fixture
    // ID as the fixture render key and will not support refreshing the current
    // fixture by selecting it again.
    renderKey: 0,
  };

  return (
    <Suspense>
      <NextRendererProvider
        rendererConfig={rendererConfig}
        selectedFixture={selectedFixture}
        readSearchParams={readSearchParams}
      >
        <ServerFixtureLoader
          moduleWrappers={moduleWrappers}
          globalDecorators={globalDecorators}
          renderMessage={renderMessage}
          selectedFixture={selectedFixture}
          fixtureProps={fixtureProps}
          fixtureParams={parseFixtureParams(searchParams['fixtureParams'])}
        />
      </NextRendererProvider>
    </Suspense>
  );
}

// Fixture options aren't passed down because they might not be serializable
function ErrorDecorator({ children }: DecoratorProps) {
  return <NextErrorCatch options={{}}>{children}</NextErrorCatch>;
}

const globalDecorators = [ErrorDecorator];

function getFixtureIdFromPageParams(
  params: NextCosmosParams
): FixtureId | null {
  return params.fixture && params.fixture !== 'index'
    ? decodeRendererUrlFixture(decodeURIComponent(params.fixture))
    : null;
}

const containerStyle: React.CSSProperties = {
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
