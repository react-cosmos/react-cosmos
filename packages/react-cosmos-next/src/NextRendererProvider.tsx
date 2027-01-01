'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import React from 'react';
import type {
  FixtureId,
  FixtureState,
  RendererConfig,
} from 'react-cosmos-core';
import { areFixtureIdsEqual, createWebRendererUrl } from 'react-cosmos-core';
import {
  GlobalErrorHandler,
  useDomRendererConnect,
  useDomRendererId,
} from 'react-cosmos-dom';
import {
  RendererProvider,
  useSelectedFixture,
} from 'react-cosmos-renderer/client';

type Props = {
  children: React.ReactNode;
  rendererConfig: RendererConfig;
  selectedFixtureId: FixtureId | null;
};
export function NextRendererProvider({
  children,
  rendererConfig: { rendererUrl, webSocketUrl },
  selectedFixtureId,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locked = searchParams.get('locked') === 'true';
  const detached = searchParams.get('detached') === 'true';

  const rendererId = useDomRendererId();
  const rendererConnect = useDomRendererConnect({ webSocketUrl, detached });

  const { selectedFixture, selectFixture: resetFixture } =
    useSelectedFixture(selectedFixtureId);

  const selectFixture = React.useCallback(
    (fixtureId: FixtureId, initialFixtureState: FixtureState) => {
      // Another fixture is another page, which selects it when it opens
      if (areFixtureIdsEqual(fixtureId, selectedFixtureId)) {
        resetFixture(fixtureId, initialFixtureState);
      }
      if (rendererUrl) {
        router.replace(
          trimHtmlExtension(
            createWebRendererUrl(rendererUrl, { fixtureId, detached })
          )
        );
      }
    },
    [detached, rendererUrl, resetFixture, router, selectedFixtureId]
  );

  const unselectFixture = React.useCallback(() => {
    if (rendererUrl) {
      router.replace(
        trimHtmlExtension(createWebRendererUrl(rendererUrl, { detached }))
      );
    }
  }, [detached, rendererUrl, router]);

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
      selectedFixture={selectedFixture}
      selectFixture={selectFixture}
      unselectFixture={unselectFixture}
      reloadRenderer={reloadRenderer}
    >
      {children}
      {typeof window !== 'undefined' && <GlobalErrorHandler />}
    </RendererProvider>
  );
}

function trimHtmlExtension(href: string) {
  return href.replace(/\.html(?=\?|$)/, '');
}
