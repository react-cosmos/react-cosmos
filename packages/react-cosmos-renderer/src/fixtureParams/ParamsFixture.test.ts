import type { FixtureParamsState } from 'react-cosmos-core';
import { ParamsFixture } from './ParamsFixture.js';

type Fixture = (props: any) => any;

function run(fixture: Fixture, fixtureParams = {}) {
  let declareParams!: (params: FixtureParamsState) => void;
  const declared = new Promise<FixtureParamsState>(resolve => {
    declareParams = resolve;
  });
  const node = () =>
    ParamsFixture({
      Component: fixture,
      fixtureProps: { extra: 1 },
      fixtureParams,
      declareParams,
    });
  return { node, declared };
}

it('passes param values and other props to the fixture', () => {
  const { node } = run(
    ({ params, extra }) => [params.select('s', { options: ['a', 'b'] }), extra],
    { s: 'b' }
  );
  expect(node()).toEqual(['b', 1]);
});

it('reports params declared after async work', async () => {
  const { node, declared } = run(async ({ params }) => {
    await Promise.resolve();
    return params.number('n', { defaultValue: 2, max: 3 });
  });
  expect(await node()).toBe(2);
  expect(await declared).toEqual({
    n: { type: 'number', defaultValue: 2, currentValue: 2, max: 3 },
  });
});

it('reports params when the fixture fails', async () => {
  const sync = run(({ params }) => {
    params.string('t', { defaultValue: 'x' });
    throw new Error('sync');
  });
  expect(sync.node).toThrow('sync');
  expect(Object.keys(await sync.declared)).toEqual(['t']);

  const async = run(async ({ params }) => {
    params.boolean('b', { defaultValue: true });
    throw new Error('async');
  });
  await expect(async.node()).rejects.toThrow('async');
  expect(Object.keys(await async.declared)).toEqual(['b']);
});

it('rejects params declared after the fixture returned', async () => {
  let params: any;
  const { node, declared } = run(props => {
    params = props.params;
    return null;
  });
  node();
  await declared;
  expect(() => params.string('t', { defaultValue: '' })).toThrow(
    'declared too late'
  );
});
