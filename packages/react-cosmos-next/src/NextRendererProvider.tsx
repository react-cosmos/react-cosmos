'use client';
import { useSearchParams } from 'next/navigation';
import React from 'react';
import type {
  FixtureId,
  ServerInputsFixtureState,
  FixtureState,
  RendererConfig,
} from 'react-cosmos-core';
import { createWebRendererUrl, getServerInputValues } from 'react-cosmos-core';
import {
  GlobalErrorHandler,
  useDomRendererConnect,
  useDomRendererId,
} from 'react-cosmos-dom';
import type { SelectedFixture } from 'react-cosmos-renderer';
import { RendererProvider } from 'react-cosmos-renderer/client';
import { useNextNavigation } from './useNextNavigation.js';

type Props = {
  children: React.ReactNode;
  rendererConfig: RendererConfig;
  selectedFixture: SelectedFixture | null;
  readSearchParams?: boolean;
};
export function NextRendererProvider({
  children,
  rendererConfig: { rendererUrl, webSocketUrl },
  selectedFixture,
  readSearchParams,
}: Props) {
  const searchParams = useSearchParams();
  const locked = searchParams.get('locked') === 'true';
  const detached = searchParams.get('detached') === 'true';

  const rendererId = useDomRendererId();
  const rendererConnect = useDomRendererConnect({ webSocketUrl, detached });

  const { renderKey, navigate, requestServerInputs } = useNextNavigation();
  const keyedFixture = React.useMemo(
    () => selectedFixture && { ...selectedFixture, renderKey },
    [renderKey, selectedFixture]
  );

  const selectFixture = React.useCallback(
    (fixtureId: FixtureId, { serverInputs }: FixtureState) => {
      if (rendererUrl) {
        navigate(
          createWebRendererUrl(rendererUrl, {
            fixtureId,
            inputValues: getServerInputValues(
              serverInputs as ServerInputsFixtureState
            ),
            detached,
          })
        );
      }
    },
    [detached, navigate, rendererUrl]
  );

  const unselectFixture = React.useCallback(() => {
    if (rendererUrl) {
      navigate(createWebRendererUrl(rendererUrl, { detached }));
    }
  }, [detached, navigate, rendererUrl]);

  const reloadRenderer = React.useCallback(() => {
    if (rendererUrl) {
      window.location.href = createWebRendererUrl(rendererUrl, { detached });
    }
  }, [detached, rendererUrl]);

  return (
    <RendererProvider
      rendererId={rendererId}
      rendererConnect={rendererConnect}
      locked={locked}
      selectedFixture={keyedFixture}
      selectFixture={selectFixture}
      requestServerInputs={readSearchParams ? requestServerInputs : undefined}
      unselectFixture={unselectFixture}
      reloadRenderer={reloadRenderer}
    >
      {children}
      {typeof window !== 'undefined' && <GlobalErrorHandler />}
    </RendererProvider>
  );
}
