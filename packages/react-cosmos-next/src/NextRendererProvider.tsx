'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import React, { useCallback, useMemo, useTransition } from 'react';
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
    (href: string) => startNavigation(() => router.replace(href)),
    [router]
  );
  const navigation = useMemo(
    () => ({
      navigating,
      replaceUrl: (href: string) =>
        startNavigation(() => router.replace(href, { scroll: false })),
    }),
    [navigating, router]
  );

  const selectFixture = useCallback(
    (fixtureId: FixtureId, { serverInputs = {} }: FixtureState) => {
      if (rendererUrl) {
        navigate(
          trimHtmlExtension(
            createWebRendererUrl(rendererUrl, {
              fixtureId,
              // Only shared inputs are sent with a selection
              inputValues: getServerInputValues(
                serverInputs as ServerInputsFixtureState
              ),
              detached,
            })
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
