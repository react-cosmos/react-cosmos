import type React from 'react';
import { createFixtureParams } from './createFixtureParams.js';
import type { FixtureParamsCollector } from './createParamsCollector.js';

type Props = {
  Component: React.ComponentType;
  fixtureProps?: Record<string, unknown>;
  collector: FixtureParamsCollector;
};

// The fixture function is called directly, instead of being rendered as an
// element, to know when it's done declaring params.
export function ParamsFixture({ Component, fixtureProps, collector }: Props) {
  const fixture = Component as (props: {}) => React.ReactNode;
  // React calls the fixture again after it suspends, which declares params again
  const { params, finish } = createFixtureParams(collector.values);
  const report = () => collector.report(finish());
  try {
    const node = fixture({ ...fixtureProps, params });
    // Params are also reported when the fixture fails. The failure can be
    // caused by a param value, which the user has to be able to change.
    Promise.resolve(node).then(report, report);
    return node;
  } catch (err) {
    report();
    throw err;
  }
}
