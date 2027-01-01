'use client';
import React from 'react';
import type { FixtureId, FixtureState } from 'react-cosmos-core';
import type { SelectedFixture } from './SelectedFixture.js';

export function useSelectedFixture(initialFixtureId: FixtureId | null) {
  const [selectedFixture, setSelectedFixture] =
    React.useState<SelectedFixture | null>(
      () =>
        initialFixtureId && {
          fixtureId: initialFixtureId,
          initialFixtureState: {},
          renderKey: 0,
        }
    );

  const selectFixture = React.useCallback(
    (fixtureId: FixtureId, initialFixtureState: FixtureState) => {
      setSelectedFixture(prevState => ({
        fixtureId,
        initialFixtureState,
        renderKey: (prevState?.renderKey ?? 0) + 1,
      }));
    },
    []
  );

  const unselectFixture = React.useCallback(() => {
    setSelectedFixture(null);
  }, []);

  return { selectedFixture, selectFixture, unselectFixture };
}
