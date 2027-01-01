'use client';
import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import React, { useCallback } from 'react';
import type {
  FixtureId,
  FixtureState,
  RendererConfig,
  ServerInputsFixtureState,
} from 'react-cosmos-core';
import { createWebRendererUrl, getServerInputValues } from 'react-cosmos-core';
import {
  GlobalErrorHandler,
  useDomRendererConnect,
  useDomRendererId,
} from 'react-cosmos-dom';
import { RendererProvider } from 'react-cosmos-renderer/client';
import { useNextNavigation } from './useNextNavigation.js';

type Props = {
  children: ReactNode;
  rendererConfig: RendererConfig;
  selectedFixtureId: FixtureId | null;
  readSearchParams?: boolean;
};
export function NextRendererProvider({
  children,
  rendererConfig: { rendererUrl, webSocketUrl },
  selectedFixtureId,
  readSearchParams,
}: Props) {
  const searchParams = useSearchParams();
  const locked = searchParams.get('locked') === 'true';
  const detached = searchParams.get('detached') === 'true';

  const rendererId = useDomRendererId();
  const rendererConnect = useDomRendererConnect({ webSocketUrl, detached });

  const { navigate, requestServerInputs } = useNextNavigation();

  const selectFixture = useCallback(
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

  const unselectFixture = useCallback(() => {
    if (rendererUrl) {
      navigate(createWebRendererUrl(rendererUrl, { detached }));
    }
  }, [detached, navigate, rendererUrl]);

  const reloadRenderer = useCallback(() => {
    if (rendererUrl) {
      window.location.href = createWebRendererUrl(rendererUrl, { detached });
    }
  }, [detached, rendererUrl]);

  return (
    <RendererProvider
      rendererId={rendererId}
      rendererConnect={rendererConnect}
      locked={locked}
      selectedFixtureId={selectedFixtureId}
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
