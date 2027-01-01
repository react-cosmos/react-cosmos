'use client';
import type { ReactNode } from 'react';
import React, { useCallback, useState } from 'react';
import type { FixtureId, RendererConnect } from 'react-cosmos-core';
import { RendererProvider } from './RendererProvider.js';

type Props = {
  children: ReactNode;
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
  const [fixtureId, setFixtureId] = useState(initialFixtureId);

  const unselectFixture = useCallback(() => {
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
