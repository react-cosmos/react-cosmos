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

  const { rendererId, rendererConnect, setLazyItems } =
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

  React.useEffect(
    () =>
      rendererConnect.onMessage(msg => {
        if (
          msg.type === 'setFixtureState' &&
          msg.payload.rendererId === rendererId
        ) {
          const { fixtureId, fixtureState } = msg.payload;
          setState(prevState =>
            // Ensure fixture state applies to currently selected fixture
            isEqual(fixtureId, props.fixtureId)
              ? { ...prevState, fixtureState, syncedFixtureState: fixtureState }
              : prevState
          );
        }
      }),
    [props.fixtureId, rendererConnect, rendererId]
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

  // While hydrating, React can compute the same state again on every render. Keep
  // the same object when nothing changed, otherwise effects that depend on it and
  // cause another render would never stop.
  const fixtureStateRef = React.useRef(state.fixtureState);
  if (!isEqual(fixtureStateRef.current, state.fixtureState)) {
    fixtureStateRef.current = state.fixtureState;
  }
  const fixtureState = fixtureStateRef.current;

  const contextValue = React.useMemo(
    () => ({
      fixtureState,
      setFixtureState,
      changeFixture,
    }),
    [changeFixture, fixtureState, setFixtureState]
  );

  return (
    <FixtureContext.Provider value={contextValue}>
      {props.children}
    </FixtureContext.Provider>
  );
}

const noLazyItem = {};
