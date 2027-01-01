'use client';
import { useContext, useEffect } from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';
import { getServerInputValues, isEqual } from 'react-cosmos-core';
import { useFixtureState } from 'react-cosmos-renderer/client';
import { parseInputsParam } from './inputsParam.js';
import { NavigationContext } from './NavigationContext.js';

// Renders the fixture again on the server when the values in fixture state are
// different from the ones in the URL. Values that change during a request are
// requested after it, so the last ones are always rendered.
export function ServerInputsRequester() {
  const { navigating, navigate } = useContext(NavigationContext);
  const [inputs] = useFixtureState<InputsFixtureState>('serverInputs');

  useEffect(() => {
    if (!inputs || navigating) return;

    const url = new URL(window.location.href);
    const values = getServerInputValues(inputs);
    if (isEqual(values, parseInputsParam(url.searchParams.get('inputs'))))
      return;

    if (Object.keys(values).length > 0)
      url.searchParams.set('inputs', JSON.stringify(values));
    else url.searchParams.delete('inputs');
    navigate(url.href, { scroll: false });
  }, [inputs, navigate, navigating]);

  return null;
}
