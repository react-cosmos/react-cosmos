import type React from 'react';
import type { FixtureParamsCollector } from './createFixtureParams.js';

type Props = {
  Component: React.ComponentType;
  fixtureProps?: Record<string, unknown>;
  collector: FixtureParamsCollector;
};

// The fixture function is called directly, instead of being rendered as an
// element, to know when it's done declaring params.
export function ParamsFixture({ Component, fixtureProps, collector }: Props) {
  const fixture = Component as (props: {}) => React.ReactNode;
  try {
    const node = fixture({ ...fixtureProps, params: collector.params });
    // Params are also reported when the fixture fails. The failure can be
    // caused by a param value, which the user has to be able to change.
    Promise.resolve(node).then(collector.report, collector.report);
    return node;
  } catch (err) {
    collector.report();
    throw err;
  }
}
