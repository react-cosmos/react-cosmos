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
  readSearchParams?: boolean;
};
export function NextRendererProvider({
  children,
  rendererConfig: { rendererUrl, webSocketUrl },
  selectedFixture,
  readSearchParams,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locked = searchParams.get('locked') === 'true';
  const detached = searchParams.get('detached') === 'true';

  const rendererId = useDomRendererId();
  const rendererConnect = useDomRendererConnect({ webSocketUrl, detached });

  // The URL is only updated after the server responds. New params wait for the
  // current navigation to finish, and only the latest ones are requested.
  const [navigating, startNavigation] = React.useTransition();
  const [nextParams, setNextParams] = React.useState<FixtureParamValues | null>(
    null
  );

  // Each request can run queries on the server, so fast ones are also limited
  const [throttled, setThrottled] = React.useState(false);
  React.useEffect(() => {
    if (!throttled) return;
    const timeoutId = setTimeout(() => setThrottled(false), 300);
    return () => clearTimeout(timeoutId);
  }, [throttled]);

  const navigate = React.useCallback(
    (href: string) => {
      setNextParams(null);
      startNavigation(() => router.replace(trimHtmlExtension(href)));
    },
    [router]
  );

  const selectFixture = React.useCallback(
    (
      fixtureId: FixtureId,
      _: FixtureState,
      fixtureParams?: FixtureParamValues
    ) => {
      if (rendererUrl) {
        navigate(
          createWebRendererUrl(rendererUrl, {
            fixtureId,
            fixtureParams,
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

  React.useEffect(() => {
    if (!nextParams || navigating || throttled) return;
    setNextParams(null);

    const url = new URL(window.location.href);
    const value =
      Object.keys(nextParams).length > 0 ? JSON.stringify(nextParams) : null;
    if (url.searchParams.get('params') === value) return;

    if (value) url.searchParams.set('params', value);
    else url.searchParams.delete('params');

    // Only the query string changes, which makes Next.js render the fixture on
    // the server without losing the client state of the current page
    startNavigation(() => router.replace(url.href, { scroll: false }));
    setThrottled(true);
  }, [navigating, nextParams, router, throttled]);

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
      setFixtureParams={readSearchParams ? setNextParams : undefined}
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
