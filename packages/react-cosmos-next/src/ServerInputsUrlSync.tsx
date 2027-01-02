'use client';
import { useContext, useEffect, useState } from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';
import { getServerInputValues, isEqual } from 'react-cosmos-core';
import { useFixtureState } from 'react-cosmos-renderer/client';
import { parseInputsParam } from './inputsParam.js';
import { NavigationContext } from './NavigationContext.js';

// Updates the URL when the values in fixture state are different, which renders
// the fixture again on the server. Values that change during a request are
// requested after it, so the last ones are always rendered.
export function ServerInputsUrlSync() {
  const { navigating, replaceUrl } = useContext(NavigationContext);
  const [inputs] = useFixtureState<InputsFixtureState>('serverInputs');

  // Each request can run queries on the server, so fast ones are also limited
  const [throttled, setThrottled] = useState(false);
  useEffect(() => {
    if (!throttled) return;
    const timeoutId = setTimeout(() => setThrottled(false), 300);
    return () => clearTimeout(timeoutId);
  }, [throttled]);

  useEffect(() => {
    if (!inputs || navigating || throttled) return;

    const url = new URL(window.location.href);
    const urlValues = parseInputsParam(url.searchParams.get('inputs'));
    // Shared values that this fixture doesn't declare stay in the URL
    const undeclared = Object.entries(urlValues).filter(
      ([name]) => !(name in inputs)
    );
    const values = {
      ...Object.fromEntries(undeclared),
      ...getServerInputValues(inputs),
    };
    if (isEqual(values, urlValues)) return;

    if (Object.keys(values).length > 0)
      url.searchParams.set('inputs', JSON.stringify(values));
    else url.searchParams.delete('inputs');
    replaceUrl(url.href);
    setThrottled(true);
  }, [inputs, navigating, replaceUrl, throttled]);

  return null;
}
