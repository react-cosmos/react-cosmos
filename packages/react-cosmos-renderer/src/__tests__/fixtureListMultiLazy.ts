import type { FixtureList } from 'react-cosmos-core';
import { uuid } from 'react-cosmos-core';
import { testRenderer } from '../testHelpers/testRenderer.js';
import { wrapDefaultExport } from '../testHelpers/wrapDefaultExport.js';

const rendererId = uuid();
const fixtures = wrapDefaultExport({
  first: { a: null, b: null, c: null },
  second: null,
});

testRenderer(
  'posts lazy fixture list with item names on fixture select',
  { rendererId, fixtures, lazy: true },
  async ({ selectFixture, fixtureListUpdate }) => {
    await fixtureListUpdate({
      rendererId,
      fixtures: {
        first: { type: 'single' },
        second: { type: 'single' },
      },
    });
    selectFixture({
      rendererId,
      fixtureId: { path: 'first' },
      fixtureState: {},
    });
    await fixtureListUpdate({
      rendererId,
      fixtures: {
        first: { type: 'multi', fixtureNames: ['a', 'b', 'c'] },
        second: { type: 'single' },
      },
    });
  }
);

testRenderer(
  'posts lazy fixture list with item names again on ping request',
  { rendererId, fixtures, lazy: true },
  async ({
    selectFixture,
    fixtureListUpdate,
    pingRenderers,
    clearResponses,
  }) => {
    const fixtureList: FixtureList = {
      first: { type: 'multi', fixtureNames: ['a', 'b', 'c'] },
      second: { type: 'single' },
    };
    selectFixture({
      rendererId,
      fixtureId: { path: 'first' },
      fixtureState: {},
    });
    await fixtureListUpdate({ rendererId, fixtures: fixtureList });
    clearResponses();
    pingRenderers();
    await fixtureListUpdate({ rendererId, fixtures: fixtureList });
  }
);
