import type { FixtureParamValues } from '../fixtureState/fixtureParams.js';
import type { FixtureId } from '../userModules/fixtureTypes.js';

export type PlaygroundParams = {
  fixture?: FixtureId;
  // Missing when all params have their default value
  fixtureParams?: FixtureParamValues;
};
