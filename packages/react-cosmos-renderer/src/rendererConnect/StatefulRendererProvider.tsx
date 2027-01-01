'use client';
import React from 'react';
import type { FixtureId, RendererConnect } from 'react-cosmos-core';
import { RendererProvider } from './RendererProvider.js';

type Props = {
  children: React.ReactNode;
  rendererId: string;
  rendererConnect: RendererConnect;
  locked: boolean;
  selectedFixtureId: FixtureId | null;
  reloadRenderer(): void;
};
export function StatefulRendererProvider({
  children,
  selectedFixtureId: initialFixtureId,
  ...otherProps
}: Props) {
  const [fixtureId, setFixtureId] = React.useState(initialFixtureId);

  const unselectFixture = React.useCallback(() => {
    setFixtureId(null);
  }, []);

  return (
    <RendererProvider
      {...otherProps}
      selectedFixtureId={fixtureId}
      selectFixture={setFixtureId}
      unselectFixture={unselectFixture}
    >
      {children}
    </RendererProvider>
  );
}
