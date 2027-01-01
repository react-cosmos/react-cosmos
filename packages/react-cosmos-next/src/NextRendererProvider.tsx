'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import React, { useCallback, useMemo, useTransition } from 'react';
import type { FixtureId, RendererConfig } from 'react-cosmos-core';
import { createWebRendererUrl } from 'react-cosmos-core';
import {
  GlobalErrorHandler,
  useDomRendererConnect,
  useDomRendererId,
} from 'react-cosmos-dom';
import { RendererProvider } from 'react-cosmos-renderer/client';
import type { NavigateOptions } from './NavigationContext.js';
import { NavigationContext } from './NavigationContext.js';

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

  const [navigating, startNavigation] = useTransition();
  const navigate = useCallback(
    (href: string, options?: NavigateOptions) =>
      startNavigation(() => router.replace(href, options)),
    [router]
  );
  const navigation = useMemo(
    () => ({ navigating, navigate }),
    [navigate, navigating]
  );

  const selectFixture = useCallback(
    (fixtureId: FixtureId) => {
      if (rendererUrl) {
        navigate(
          trimHtmlExtension(
            createWebRendererUrl(rendererUrl, { fixtureId, detached })
          )
        );
      }
    },
    [detached, navigate, rendererUrl]
  );

  const unselectFixture = useCallback(() => {
    if (rendererUrl) {
      navigate(
        trimHtmlExtension(createWebRendererUrl(rendererUrl, { detached }))
      );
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
      unselectFixture={unselectFixture}
      reloadRenderer={reloadRenderer}
    >
      <NavigationContext.Provider value={navigation}>
        {children}
      </NavigationContext.Provider>
      {typeof window !== 'undefined' && <GlobalErrorHandler />}
    </RendererProvider>
  );
}

function trimHtmlExtension(href: string) {
  return href.replace(/\.html(?=\?|$)/, '');
}
