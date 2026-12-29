'use client';
import React from 'react';
import type {
  FixtureId,
  FixtureListItem,
  FixtureState,
  SetFixtureState,
} from 'react-cosmos-core';
import { isEqual } from 'react-cosmos-core';
import { FixtureContext } from '../fixture/FixtureContext.js';
import type { ReceivedFixtureState } from '../rendererConnect/RendererContext.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';

type Props = {
  children: React.ReactNode;
  fixtureId: FixtureId;
  initialFixtureState?: FixtureState;
  fixtureItem: FixtureListItem;
  fixtureOptions: {};
  lazy: boolean;
};

type State = {
  fixtureState: FixtureState;
  syncedFixtureState: FixtureState;
};

export function FixtureProvider(props: Props) {
  const [state, setState] = React.useState<State>({
    fixtureState: props.initialFixtureState || {},
    syncedFixtureState: {},
  });

  const { rendererId, rendererConnect, receivedFixtureStateRef, setLazyItems } =
    React.useContext(RendererContext);

  React.useEffect(() => {
    // Only multi fixtures have extra info that isn't already available in the
    // fixture list provided to the Cosmos UI (fixture names, which in lazy mode
    // are revealed after importing a fixture module).
    if (props.lazy) {
      setLazyItems(
        props.fixtureItem.type === 'multi'
          ? { [props.fixtureId.path]: props.fixtureItem }
          : noLazyItem
      );
    }
  }, [props.fixtureId.path, props.fixtureItem, props.lazy, setLazyItems]);

  React.useEffect(() => {
    rendererConnect.postMessage({
      type: 'fixtureLoaded',
      payload: {
        rendererId,
        fixture: props.fixtureItem,
        fixtureOptions: props.fixtureOptions,
      },
    });
  }, [props.fixtureItem, props.fixtureOptions, rendererConnect, rendererId]);

  React.useEffect(() => {
    if (!isEqual(state.fixtureState, state.syncedFixtureState)) {
      rendererConnect.postMessage({
        type: 'fixtureStateChange',
        payload: {
          rendererId,
          fixtureId: props.fixtureId,
          fixtureState: state.fixtureState,
        },
      });
      setState(prevState => ({
        ...prevState,
        syncedFixtureState: state.fixtureState,
      }));
    }
  }, [
    props.fixtureId,
    rendererConnect,
    rendererId,
    state.fixtureState,
    state.syncedFixtureState,
  ]);

  const receiveFixtureState = React.useCallback(
    ({ fixtureId, fixtureState }: ReceivedFixtureState) => {
      // Ensure fixture state applies to currently selected fixture
      if (isEqual(fixtureId, props.fixtureId))
        setState(prevState => ({
          ...prevState,
          fixtureState,
          syncedFixtureState: fixtureState,
        }));
    },
    [props.fixtureId]
  );

  // Fixture state received later is handled below
  const mountedRef = React.useRef(false);
  React.useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    if (receivedFixtureStateRef.current)
      receiveFixtureState(receivedFixtureStateRef.current);
  }, [receiveFixtureState, receivedFixtureStateRef]);

  React.useEffect(
    () =>
      rendererConnect.onMessage(msg => {
        if (
          msg.type === 'setFixtureState' &&
          msg.payload.rendererId === rendererId
        ) {
          receiveFixtureState(msg.payload);
        }
      }),
    [receiveFixtureState, rendererConnect, rendererId]
  );

  const setFixtureState = React.useCallback<SetFixtureState>(
    stateUpdate => {
      setState(prevState => ({
        ...prevState,
        fixtureState: stateUpdate(prevState.fixtureState),
      }));
    },
    [setState]
  );

  const changeFixture = React.useCallback(
    (path: string, name?: string) => {
      rendererConnect.postMessage({
        type: 'fixtureChange',
        payload: {
          rendererId,
          fixtureId: { path, name },
        },
      });
    },
    [rendererConnect, rendererId]
  );

  const contextValue = React.useMemo(
    () => ({
      fixtureState: state.fixtureState,
      setFixtureState,
      changeFixture,
    }),
    [changeFixture, setFixtureState, state.fixtureState]
  );

  return (
    <FixtureContext.Provider value={contextValue}>
      {props.children}
    </FixtureContext.Provider>
  );
}

const noLazyItem = {};
