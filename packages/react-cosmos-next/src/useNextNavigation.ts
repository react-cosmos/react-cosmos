import { useRouter } from 'next/navigation';
import React from 'react';
import type { FixtureParamsState } from 'react-cosmos-core';
import {
  getFixtureParamValues,
  isEqual,
  parseFixtureParams,
} from 'react-cosmos-core';

// Selecting a fixture navigates right away. Fixture params only change the query
// string and wait for the current navigation to finish, after which only the
// latest ones are requested.
export function useNextNavigation() {
  const router = useRouter();

  // Next.js only updates the URL after the server responds
  const [navigating, startNavigation] = React.useTransition();
  const [nextParams, setNextParams] = React.useState<FixtureParamsState | null>(
    null
  );

  // Each request can run queries on the server, so fast ones are also limited
  const [throttled, setThrottled] = React.useState(false);
  React.useEffect(() => {
    if (!throttled) return;
    const timeoutId = setTimeout(() => setThrottled(false), 300);
    return () => clearTimeout(timeoutId);
  }, [throttled]);

  React.useEffect(() => {
    if (!nextParams || navigating || throttled) return;
    setNextParams(null);

    const url = new URL(window.location.href);
    const prevValues = parseFixtureParams(url.searchParams.get('params'));
    // Shared values that this fixture doesn't declare can stay in the URL
    const values = { ...prevValues };
    Object.keys(nextParams).forEach(name => delete values[name]);
    Object.assign(values, getFixtureParamValues(nextParams));
    if (isEqual(values, prevValues)) return;

    if (Object.keys(values).length > 0)
      url.searchParams.set('params', JSON.stringify(values));
    else url.searchParams.delete('params');

    // Only the query string changes, which makes Next.js render the fixture on
    // the server without losing the client state of the current page
    startNavigation(() => router.replace(url.href, { scroll: false }));
    setThrottled(true);
  }, [navigating, nextParams, router, throttled]);

  const navigate = React.useCallback(
    (href: string) => {
      setNextParams(null);
      startNavigation(() => router.replace(trimHtmlExtension(href)));
    },
    [router]
  );

  return { navigate, setFixtureParams: setNextParams };
}

function trimHtmlExtension(href: string) {
  return href.replace(/\.html(?=\?|$)/, '');
}
