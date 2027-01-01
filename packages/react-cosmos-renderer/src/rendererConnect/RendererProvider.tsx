'use client';
import React from 'react';
import type {
  FixtureId,
  FixtureList,
  FixtureState,
  RendererConnect,
} from 'react-cosmos-core';
import { areFixtureIdsEqual } from 'react-cosmos-core';
import { RendererContext } from './RendererContext.js';

type Props = {
  children: React.ReactNode;
  rendererId: string;
  rendererConnect: RendererConnect;
  locked: boolean;
  selectedFixtureId: FixtureId | null;
  selectFixture(fixtureId: FixtureId): void;
  unselectFixture(): void;
  reloadRenderer(): void;
};
export function RendererProvider(props: Props) {
  const [lazyItems, setLazyItems] = React.useState<FixtureList>({});

  const { selectedFixtureId, selectFixture: onSelectFixture } = props;
  const [{ renderKey, initialFixtureState }, setResetState] = React.useState<{
    renderKey: number;
    initialFixtureState: FixtureState;
  }>({ renderKey: 0, initialFixtureState: {} });

  const selectedFixture = React.useMemo(
    () =>
      selectedFixtureId && {
        fixtureId: selectedFixtureId,
        initialFixtureState,
        renderKey,
      },
    [initialFixtureState, renderKey, selectedFixtureId]
  );

  const selectFixture = React.useCallback(
    (fixtureId: FixtureId, nextFixtureState: FixtureState) => {
      // Selecting the same fixture again resets it. Other fixtures start fresh
      // anyway, and until they open the current one should stay as it is.
      const reset = areFixtureIdsEqual(fixtureId, selectedFixtureId);
      setResetState(prevState => ({
        renderKey: reset ? prevState.renderKey + 1 : prevState.renderKey,
        initialFixtureState: nextFixtureState,
      }));
      onSelectFixture(fixtureId);
    },
    [onSelectFixture, selectedFixtureId]
  );

  const value = React.useMemo(() => {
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
