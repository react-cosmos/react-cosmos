import { waitFor } from '@testing-library/react';
import React from 'react';
import { uuid } from 'react-cosmos-core';
import { testRenderer } from '../testHelpers/testRenderer.js';
import { wrapDefaultExport } from '../testHelpers/wrapDefaultExport.js';

type Props = {
  children: React.ReactNode;
};

const rendererId = uuid();
const fixtures = wrapDefaultExport({
  'src/foo/__fixtures__/default.js': 'Hello!',
});
const decorators = wrapDefaultExport({
  'src/decorator.js': ({ children }: Props) => <>Decorated at src{children}</>,
  'src/foo/decorator.js': ({ children }: Props) => (
    <>Decorated at src/foo{children}</>
  ),
  'src/bar/decorator.js': ({ children }: Props) => (
    <>Decorated at src/bar{children}</>
  ),
});

testRenderer(
  'renders lazy selected fixture inside decorator',
  { rendererId, fixtures, decorators, lazy: true },
  async ({ rootText, selectFixture }) => {
    const [path] = Object.keys(fixtures);
    selectFixture({
      rendererId,
      fixtureId: { path },
      fixtureState: {},
    });
    // "src/bar/decorator" should be omitted because it's not a placed in
    // a parent directory of the selected fixture
    await waitFor(() =>
      expect(rootText()).toEqual(
        ['Decorated at src', 'Decorated at src/foo', 'Hello!'].join('')
      )
    );
  }
);

const renderDecorator = vi.fn(({ children }: Props) => children);

testRenderer(
  'renders once when the fixture names are revealed',
  {
    rendererId,
    fixtures: wrapDefaultExport({ 'src/multi.js': { one: 'One' } }),
    decorators: wrapDefaultExport({ 'src/decorator.js': renderDecorator }),
    selectedFixtureId: { path: 'src/multi.js', name: 'one' },
    lazy: true,
  },
  async ({ rootText, fixtureListUpdate }) => {
    await waitFor(() => expect(rootText()).toBe('One'));
    await fixtureListUpdate({
      rendererId,
      fixtures: { 'src/multi.js': { type: 'multi', fixtureNames: ['one'] } },
    });
    expect(renderDecorator).toHaveBeenCalledTimes(1);
  }
);
