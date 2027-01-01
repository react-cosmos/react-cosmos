'use client';
import React from 'react';
import type {
  FixtureId,
  FixtureListItem,
  FixtureState,
  SetFixtureState,
} from 'react-cosmos-core';
import { isEqual, stringifyFixtureId } from 'react-cosmos-core';
import { FixtureContext } from '../fixture/FixtureContext.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';

type Props = {
  children: React.ReactNode;
  fixtureId: FixtureId;
  fixtureItem: FixtureListItem;
  fixtureOptions: {};
  lazy: boolean;
};

type State = {
  fixtureState: FixtureState;
  syncedFixtureState: FixtureState;
};

// Selecting a fixture resets it, also when it was already selected. The render key
// comes from the context because it only changes on the client, while in Next.js
// the props of this component come from the server.
export function FixtureProvider(props: Props) {
  const { selectedFixture } = React.useContext(RendererContext);
  const { renderKey = 0, initialFixtureState = {} } = selectedFixture ?? {};
  return (
    <FixtureStateProvider
      key={`${stringifyFixtureId(props.fixtureId)}-${renderKey}`}
      {...props}
      initialFixtureState={initialFixtureState}
    />
  );
}

function FixtureStateProvider(
  props: Props & { initialFixtureState: FixtureState }
) {
  const [state, setState] = React.useState<State>({
    fixtureState: props.initialFixtureState,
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
          // Fixture IDs are compared by their keys, so { path, name: undefined }
          // wouldn't match the { path } that Next.js reads from the URL
          fixtureId: name === undefined ? { path } : { path, name },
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
