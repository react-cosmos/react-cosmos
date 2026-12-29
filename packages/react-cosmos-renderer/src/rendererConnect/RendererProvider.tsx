'use client';
import React from 'react';
import type {
  FixtureId,
  FixtureList,
  FixtureState,
  RendererConnect,
} from 'react-cosmos-core';
import type { SelectedFixture } from '../fixtureLoaders/SelectedFixture.js';
import type { ReceivedFixtureState } from './RendererContext.js';
import { RendererContext } from './RendererContext.js';

type Props = {
  children: React.ReactNode;
  rendererId: string;
  rendererConnect: RendererConnect;
  locked: boolean;
  selectedFixture: SelectedFixture | null;
  selectFixture(fixtureId: FixtureId, initialFixtureState: FixtureState): void;
  unselectFixture(): void;
  reloadRenderer(): void;
};
export function RendererProvider(props: Props) {
  const { rendererId, rendererConnect } = props;

  // The Cosmos UI can send fixture state before the fixture is loaded
  const receivedFixtureStateRef = React.useRef<ReceivedFixtureState | null>(
    null
  );
  React.useEffect(
    () =>
      rendererConnect.onMessage(msg => {
        if (
          msg.type === 'setFixtureState' &&
          msg.payload.rendererId === rendererId
        ) {
          receivedFixtureStateRef.current = msg.payload;
        } else if (
          msg.type === 'selectFixture' &&
          msg.payload.rendererId === rendererId
        ) {
          receivedFixtureStateRef.current = null;
        }
      }),
    [rendererConnect, rendererId]
  );

  const [lazyItems, setLazyItems] = React.useState<FixtureList>({});

  const value = React.useMemo(() => {
    return {
      rendererId,
      rendererConnect,
      locked: props.locked,
      selectedFixture: props.selectedFixture,
      selectFixture: props.selectFixture,
      unselectFixture: props.unselectFixture,
      reloadRenderer: props.reloadRenderer,
      receivedFixtureStateRef,
      lazyItems,
      setLazyItems,
    };
  }, [
    lazyItems,
    props.locked,
    props.reloadRenderer,
    props.selectFixture,
    props.selectedFixture,
    props.unselectFixture,
    rendererConnect,
    rendererId,
  ]);

  return (
    <RendererContext.Provider value={value}>
      {props.children}
    </RendererContext.Provider>
  );
}
