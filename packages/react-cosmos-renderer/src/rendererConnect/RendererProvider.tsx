'use client';
import type { ReactNode } from 'react';
import React, { useCallback, useMemo, useState } from 'react';
import type {
  FixtureId,
  FixtureList,
  FixtureState,
  RendererConnect,
} from 'react-cosmos-core';
import { areFixtureIdsEqual } from 'react-cosmos-core';
import { RendererContext } from './RendererContext.js';

type Props = {
  children: ReactNode;
  rendererId: string;
  rendererConnect: RendererConnect;
  locked: boolean;
  selectedFixtureId: FixtureId | null;
  selectFixture(fixtureId: FixtureId): void;
  unselectFixture(): void;
  reloadRenderer(): void;
};
export function RendererProvider(props: Props) {
  const { selectedFixtureId, selectFixture: onSelectFixture } = props;

  const [renderKey, setRenderKey] = useState(0);
  const [initialFixtureState, setInitialFixtureState] = useState<FixtureState>(
    {}
  );
  const [lazyItems, setLazyItems] = useState<FixtureList>({});

  const selectedFixture = useMemo(
    () =>
      selectedFixtureId && {
        fixtureId: selectedFixtureId,
        initialFixtureState,
        renderKey,
      },
    [initialFixtureState, renderKey, selectedFixtureId]
  );

  const selectFixture = useCallback(
    (fixtureId: FixtureId, fixtureState: FixtureState) => {
      setInitialFixtureState(fixtureState);
      // Only the same fixture needs a new key. Changing it for another fixture
      // would reset the current one while the other one loads.
      if (areFixtureIdsEqual(fixtureId, selectedFixtureId)) {
        setRenderKey(prevKey => prevKey + 1);
      }
      onSelectFixture(fixtureId);
    },
    [onSelectFixture, selectedFixtureId]
  );

  const value = useMemo(() => {
    return {
      rendererId: props.rendererId,
      rendererConnect: props.rendererConnect,
      locked: props.locked,
      selectedFixture,
      selectFixture,
      unselectFixture: props.unselectFixture,
      reloadRenderer: props.reloadRenderer,
      lazyItems,
      setLazyItems,
    };
  }, [
    lazyItems,
    props.locked,
    props.reloadRenderer,
    props.rendererConnect,
    props.rendererId,
    props.unselectFixture,
    selectFixture,
    selectedFixture,
  ]);

  return (
    <RendererContext.Provider value={value}>
      {props.children}
    </RendererContext.Provider>
  );
}
