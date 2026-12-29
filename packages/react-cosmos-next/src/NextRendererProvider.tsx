'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import React from 'react';
import type {
  FixtureId,
  FixtureParamValues,
  FixtureState,
  RendererConfig,
} from 'react-cosmos-core';
import { createWebRendererUrl } from 'react-cosmos-core';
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

  // The URL is only updated after the server responds. Until then, new values
  // have to be compared with the requested ones.
  const pendingQueryRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (searchParams.toString() === pendingQueryRef.current)
      pendingQueryRef.current = null;
  }, [searchParams]);

  const selectFixture = React.useCallback(
    (
      fixtureId: FixtureId,
      _: FixtureState,
      fixtureParams?: FixtureParamValues
    ) => {
      if (rendererUrl) {
        pendingQueryRef.current = null;
        router.replace(
          trimHtmlExtension(
            createWebRendererUrl(rendererUrl, {
              fixtureId,
              fixtureParams,
              detached,
            })
          )
        );
      }
    },
    [detached, rendererUrl, router]
  );

  // Only the query string changes, which makes Next.js render the fixture on the
  // server without losing the client state of the current page
  const setFixtureParams = React.useCallback(
    (fixtureParams: FixtureParamValues) => {
      const params = new URLSearchParams(window.location.search);
      const currentQuery = pendingQueryRef.current ?? params.toString();

      params.delete('fixtureParams');
      if (Object.keys(fixtureParams).length > 0)
        params.set('fixtureParams', JSON.stringify(fixtureParams));

      const query = params.toString();
      if (query !== currentQuery) {
        pendingQueryRef.current = query;
        router.replace(`${window.location.pathname}?${query}`);
      }
    },
    [router]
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
      setFixtureParams={setFixtureParams}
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
