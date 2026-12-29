'use client';
import React from 'react';
import type {
  FixtureId,
  FixtureParamsState,
  FixtureParamValues,
} from 'react-cosmos-core';
import { isEqual } from 'react-cosmos-core';
import { RendererContext } from '../rendererConnect/RendererContext.js';

type FixtureParamsContextValue = {
  fixtureId: FixtureId;
  fixtureParams: FixtureParamValues;
  declared: Promise<FixtureParamsState>;
};

export const FixtureParamsContext =
  React.createContext<FixtureParamsContextValue | null>(null);

type Props = FixtureParamsContextValue & { children: React.ReactNode };

export function FixtureParamsProvider({
  children,
  fixtureId,
  fixtureParams,
  declared,
}: Props) {
  const { rendererId, rendererConnect, setFixtureParams } =
    React.useContext(RendererContext);

  // These can be newer than the params used to render the fixture on the server
  const [requestedParams, setRequestedParams] = React.useState(fixtureParams);
  React.useEffect(
    () =>
      rendererConnect.onMessage(msg => {
        if (
          setFixtureParams &&
          msg.type === 'setFixtureParams' &&
          msg.payload.rendererId === rendererId &&
          isEqual(msg.payload.fixtureId, fixtureId)
        )
          setRequestedParams(msg.payload.fixtureParams);
      }),
    [fixtureId, rendererConnect, rendererId, setFixtureParams]
  );

  const value = React.useMemo(
    () => ({ fixtureId, fixtureParams: requestedParams, declared }),
    [declared, fixtureId, requestedParams]
  );
  return (
    <FixtureParamsContext.Provider value={value}>
      {children}
    </FixtureParamsContext.Provider>
  );
}
