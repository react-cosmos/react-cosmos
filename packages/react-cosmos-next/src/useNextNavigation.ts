import { useRouter } from 'next/navigation';
import React from 'react';
import type { ServerInputsFixtureState } from 'react-cosmos-core';
import {
  getServerInputValues,
  isEqual,
  parseServerInputs,
} from 'react-cosmos-core';

// Selecting a fixture navigates right away. Server inputs only change the query
// string and wait for the current navigation to finish, after which only the
// latest ones are requested.
export function useNextNavigation() {
  const router = useRouter();

  // Next.js only updates the URL after the server responds
  const [navigating, startNavigation] = React.useTransition();
  const [nextInputs, setNextInputs] =
    React.useState<ServerInputsFixtureState | null>(null);

  // Each request can run queries on the server, so fast ones are also limited
  const [throttled, setThrottled] = React.useState(false);
  React.useEffect(() => {
    if (!throttled) return;
    const timeoutId = setTimeout(() => setThrottled(false), 300);
    return () => clearTimeout(timeoutId);
  }, [throttled]);

  React.useEffect(() => {
    if (!nextInputs || navigating || throttled) return;
    // Keep newer inputs that were set since the last render
    setNextInputs(prev => (prev === nextInputs ? null : prev));

    const url = new URL(window.location.href);
    const prevValues = parseServerInputs(url.searchParams.get('inputs'));
    // Shared values that this fixture doesn't declare can stay in the URL
    const values = { ...prevValues };
    Object.keys(nextInputs).forEach(name => delete values[name]);
    Object.assign(values, getServerInputValues(nextInputs));
    if (isEqual(values, prevValues)) return;

    if (Object.keys(values).length > 0)
      url.searchParams.set('inputs', JSON.stringify(values));
    else url.searchParams.delete('inputs');

    // Only the query string changes, which makes Next.js render the fixture on
    // the server without losing the client state of the current page
    startNavigation(() => router.replace(url.href, { scroll: false }));
    setThrottled(true);
  }, [navigating, nextInputs, router, throttled]);

  // Selecting the same fixture again has to reset its client state, but only when
  // the server responds
  const [renderKey, setRenderKey] = React.useState(0);
  const navigate = React.useCallback(
    (href: string) => {
      setNextInputs(null);
      startNavigation(() => setRenderKey(prevKey => prevKey + 1));
      startNavigation(() => router.replace(trimHtmlExtension(href)));
    },
    [router]
  );

  return { renderKey, navigate, requestServerInputs: setNextInputs };
}

function trimHtmlExtension(href: string) {
  return href.replace(/\.html(?=\?|$)/, '');
}
