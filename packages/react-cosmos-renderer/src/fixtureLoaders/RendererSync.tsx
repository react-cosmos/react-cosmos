'use client';
import React from 'react';
import type { FixtureList } from 'react-cosmos-core';
import { isEqual } from 'react-cosmos-core';
import { RendererContext } from '../rendererConnect/RendererContext.js';

type Props = {
  children: React.ReactNode;
  fixtures: FixtureList;
};
export function RendererSync({ children, fixtures }: Props) {
  const {
    rendererId,
    rendererConnect,
    locked,
    selectedFixture,
    selectFixture,
    setFixtureParams,
    unselectFixture,
    reloadRenderer,
    lazyItems,
  } = React.useContext(RendererContext);

  const selectedFixtureId = selectedFixture?.fixtureId;

  const readyRef = React.useRef(false);
  React.useEffect(() => {
    if (!readyRef.current) {
      rendererConnect.postMessage({
        type: 'rendererReady',
        payload: {
          rendererId,
          selectedFixtureId,
        },
      });
      readyRef.current = true;
    }
  }, [rendererConnect, rendererId, selectedFixtureId]);

  React.useEffect(() => {
    rendererConnect.postMessage({
      type: 'fixtureListUpdate',
      payload: {
        rendererId,
        fixtures: { ...fixtures, ...lazyItems },
      },
    });
  }, [fixtures, lazyItems, rendererConnect, rendererId]);

  React.useEffect(
    () =>
      rendererConnect.onMessage(msg => {
        if (msg.type === 'pingRenderers') {
          rendererConnect.postMessage({
            type: 'rendererReady',
            payload: {
              rendererId,
              selectedFixtureId,
            },
          });
          rendererConnect.postMessage({
            type: 'fixtureListUpdate',
            payload: {
              rendererId,
              fixtures: { ...fixtures, ...lazyItems },
            },
          });
        } else if (
          msg.type === 'reloadRenderer' &&
          msg.payload.rendererId === rendererId
        ) {
          reloadRenderer();
        }
      }),
    [
      fixtures,
      lazyItems,
      reloadRenderer,
      rendererConnect,
      rendererId,
      selectedFixtureId,
    ]
  );

  React.useEffect(
    () =>
      rendererConnect.onMessage(msg => {
        if (
          !locked &&
          msg.type === 'selectFixture' &&
          msg.payload.rendererId === rendererId
        ) {
          const { fixtureId, fixtureState, fixtureParams } = msg.payload;
          selectFixture(fixtureId, fixtureState, fixtureParams);
        } else if (
          !locked &&
          msg.type === 'unselectFixture' &&
          msg.payload.rendererId === rendererId
        ) {
          unselectFixture();
        }
      }),
    [locked, rendererConnect, rendererId, selectFixture, unselectFixture]
  );

  React.useEffect(
    () =>
      rendererConnect.onMessage(msg => {
        if (
          msg.type === 'setFixtureParams' &&
          msg.payload.rendererId === rendererId &&
          isEqual(msg.payload.fixtureId, selectedFixtureId)
        ) {
          setFixtureParams?.(msg.payload.fixtureParams);
        }
      }),
    [rendererConnect, rendererId, selectedFixtureId, setFixtureParams]
  );

  return children;
}
