import type { FixtureParamsState, FixtureParamValues } from 'react-cosmos-core';

export type FixtureParamsCollector = ReturnType<typeof createParamsCollector>;

export function createParamsCollector(values: FixtureParamValues) {
  let report!: (declared: FixtureParamsState) => void;
  const declared = new Promise<FixtureParamsState>(res => (report = res));
  return { values, declared, report };
}
