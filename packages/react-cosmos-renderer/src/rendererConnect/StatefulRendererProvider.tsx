'use client';
import React from 'react';
import type { FixtureId, RendererConnect } from 'react-cosmos-core';
import { RendererProvider } from './RendererProvider.js';
import { useSelectedFixture } from './useSelectedFixture.js';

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
  selectedFixtureId,
  ...otherProps
}: Props) {
  return (
    <RendererProvider
      {...otherProps}
      {...useSelectedFixture(selectedFixtureId)}
    >
      {children}
    </RendererProvider>
  );
}
