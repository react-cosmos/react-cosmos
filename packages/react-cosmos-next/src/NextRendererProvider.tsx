'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import React, { useCallback } from 'react';
import type { FixtureId, RendererConfig } from 'react-cosmos-core';
import { createWebRendererUrl } from 'react-cosmos-core';
import {
  GlobalErrorHandler,
  useDomRendererConnect,
  useDomRendererId,
} from 'react-cosmos-dom';
import { RendererProvider } from 'react-cosmos-renderer/client';

type Props = {
  children: ReactNode;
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

  const selectFixture = useCallback(
    (fixtureId: FixtureId) => {
      if (rendererUrl) {
        router.replace(
          trimHtmlExtension(
            createWebRendererUrl(rendererUrl, { fixtureId, detached })
          )
        );
      }
    },
    [detached, rendererUrl, router]
  );

  const unselectFixture = useCallback(() => {
    if (rendererUrl) {
      router.replace(
        trimHtmlExtension(createWebRendererUrl(rendererUrl, { detached }))
      );
    }
  }, [detached, rendererUrl, router]);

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
