import React from 'react';
import type {
  FixtureId,
  FixtureList,
  FixtureState,
  RendererConnect,
  SetFixtureStateRequest,
} from 'react-cosmos-core';
import type { SelectedFixture } from '../fixtureLoaders/SelectedFixture.js';

export type ReceivedFixtureState = SetFixtureStateRequest['payload'];

export type RendererContextValue = {
  rendererId: string;
  rendererConnect: RendererConnect;
  locked: boolean;
  selectedFixture: SelectedFixture | null;
  selectFixture(fixtureId: FixtureId, initialFixtureState: FixtureState): void;
  unselectFixture(): void;
  reloadRenderer(): void;
  receivedFixtureStateRef: React.RefObject<ReceivedFixtureState | null>;
  lazyItems: FixtureList;
  setLazyItems(nextItems: FixtureList): void;
};

export const RendererContext = React.createContext<RendererContextValue>({
  rendererId: 'default-renderer-id',
  rendererConnect: {
    postMessage: () => {},
    onMessage: () => () => {},
  },
  locked: false,
  selectedFixture: null,
  selectFixture: () => {},
  unselectFixture: () => {},
  reloadRenderer: () => {},
  receivedFixtureStateRef: { current: null },
  lazyItems: {},
  setLazyItems: () => {},
});
