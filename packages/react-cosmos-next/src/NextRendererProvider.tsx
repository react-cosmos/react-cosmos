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
import type { SelectedFixture } from 'react-cosmos-renderer';
import { RendererProvider } from 'react-cosmos-renderer/client';

type Props = {
  children: React.ReactNode;
  rendererConfig: RendererConfig;
  selectedFixture: SelectedFixture | null;
};
export function NextRendererProvider({
  children,
  rendererConfig: { rendererUrl, webSocketUrl },
  selectedFixture,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locked = searchParams.get('locked') === 'true';
  const detached = searchParams.get('detached') === 'true';

  const rendererId = useDomRendererId();
  const rendererConnect = useDomRendererConnect({ webSocketUrl, detached });

  // Selecting another fixture changes the page, which mounts everything again.
  // Selecting the same one doesn't, so it has to be reset here.
  const [resetState, setResetState] = React.useState({
    renderKey: 0,
    initialFixtureState: {},
  });
  const currentFixture = React.useMemo(
    () => selectedFixture && { ...selectedFixture, ...resetState },
    [resetState, selectedFixture]
  );

  const selectFixture = React.useCallback(
    (fixtureId: FixtureId, initialFixtureState: FixtureState) => {
      if (areFixtureIdsEqual(fixtureId, selectedFixture?.fixtureId)) {
        setResetState(prevState => ({
          renderKey: prevState.renderKey + 1,
          initialFixtureState,
        }));
      }
      if (rendererUrl) {
        router.replace(
          trimHtmlExtension(
            createWebRendererUrl(rendererUrl, { fixtureId, detached })
          )
        );
      }
    },
    [detached, rendererUrl, router, selectedFixture]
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
      selectedFixture={currentFixture}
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
