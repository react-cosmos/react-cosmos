import type { ServerInputsFixtureState } from 'react-cosmos-core';
import { FixtureWithInputs } from './FixtureWithInputs.js';

type Fixture = (props: any) => any;

function run(fixture: Fixture, inputValues = {}) {
  let declareInputs!: (inputs: ServerInputsFixtureState) => void;
  const declared = new Promise<ServerInputsFixtureState>(resolve => {
    declareInputs = resolve;
  });
  const node = () =>
    FixtureWithInputs({
      Component: fixture,
      fixtureProps: { extra: 1 },
      inputValues,
      declareInputs,
    });
  return { node, declared };
}

it('passes input values and other props to the fixture', () => {
  const { node } = run(
    ({ inputs, extra }) => [inputs.select('s', { options: ['a', 'b'] }), extra],
    { s: 'b' }
  );
  expect(node()).toEqual(['b', 1]);
});

it('reports inputs declared after async work', async () => {
  const { node, declared } = run(async ({ inputs }) => {
    await Promise.resolve();
    return inputs.number('n', { defaultValue: 2, max: 3 });
  });
  expect(await node()).toBe(2);
  expect(await declared).toEqual({
    n: { type: 'number', defaultValue: 2, currentValue: 2, max: 3 },
  });
});

it('reports inputs when the fixture fails', async () => {
  const sync = run(({ inputs }) => {
    inputs.string('t', { defaultValue: 'x' });
    throw new Error('sync');
  });
  expect(sync.node).toThrow('sync');
  expect(Object.keys(await sync.declared)).toEqual(['t']);

  const async = run(async ({ inputs }) => {
    inputs.boolean('b', { defaultValue: true });
    throw new Error('async');
  });
  await expect(async.node()).rejects.toThrow('async');
  expect(Object.keys(await async.declared)).toEqual(['b']);
});

it('rejects inputs declared after the fixture returned', async () => {
  let inputs: any;
  const { node, declared } = run(props => {
    inputs = props.inputs;
    return null;
  });
  node();
  await declared;
  expect(() => inputs.string('t', { defaultValue: '' })).toThrow(
    'declared too late'
  );
});
