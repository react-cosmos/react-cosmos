import type {
  FixtureId,
  FixtureParamValues,
  PlaygroundParams,
} from 'react-cosmos-core';

export type RouterSpec = {
  name: 'router';
  config: {
    initialFixtureId: null | FixtureId;
  };
  state: {
    urlParams: PlaygroundParams;
    // Included in the URL when selecting another fixture
    sharedFixtureParams: FixtureParamValues;
  };
  methods: {
    getSelectedFixtureId(): null | FixtureId;
    selectFixture(fixtureId: FixtureId): void;
    unselectFixture(): void;
    getFixtureParams(): FixtureParamValues;
    setFixtureParams(
      update: (prev: FixtureParamValues) => FixtureParamValues
    ): void;
    shareFixtureParams(names: string[]): void;
  };
  events: {
    fixtureSelect(fixtureId: FixtureId): void;
    fixtureReselect(fixtureId: FixtureId): void;
    fixtureUnselect(): void;
    fixtureParamsChange(): void;
  };
};
