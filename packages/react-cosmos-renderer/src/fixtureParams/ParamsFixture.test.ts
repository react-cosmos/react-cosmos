import { createParamsCollector } from './createParamsCollector.js';
import { ParamsFixture } from './ParamsFixture.js';

type Fixture = (props: any) => any;

function run(fixture: Fixture, values = {}) {
  const collector = createParamsCollector(values);
  const node = () =>
    ParamsFixture({
      Component: fixture,
      fixtureProps: { extra: 1 },
      collector,
    });
  return { node, collector };
}

it('passes param values and other props to the fixture', () => {
  const { node } = run(
    ({ params, extra }) => [params.select('s', { options: ['a', 'b'] }), extra],
    { s: 'b' }
  );
  expect(node()).toEqual(['b', 1]);
});

it('reports params declared after async work', async () => {
  const { node, collector } = run(async ({ params }) => {
    await Promise.resolve();
    return params.number('n', { defaultValue: 2, max: 3 });
  });
  expect(await node()).toBe(2);
  expect(await collector.declared).toEqual({
    n: { type: 'number', defaultValue: 2, currentValue: 2, max: 3 },
  });
});

it('reports params when the fixture fails', async () => {
  const sync = run(({ params }) => {
    params.string('t', { defaultValue: 'x' });
    throw new Error('sync');
  });
  expect(sync.node).toThrow('sync');
  expect(Object.keys(await sync.collector.declared)).toEqual(['t']);

  const async = run(async ({ params }) => {
    params.boolean('b', { defaultValue: true });
    throw new Error('async');
  });
  await expect(async.node()).rejects.toThrow('async');
  expect(Object.keys(await async.collector.declared)).toEqual(['b']);
});

it('rejects params declared after the fixture returned', async () => {
  let params: any;
  const { node, collector } = run(props => {
    params = props.params;
    return null;
  });
  node();
  await collector.declared;
  expect(() => params.string('t', { defaultValue: '' })).toThrow(
    'declared too late'
  );
});
