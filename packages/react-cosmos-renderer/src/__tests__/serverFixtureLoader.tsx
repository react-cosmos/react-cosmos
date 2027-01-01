import React from 'react';
import type {
  DecoratorProps,
  ReactFixture,
  ServerInputValues,
} from 'react-cosmos-core';
import { prerender } from 'react-dom/static';
import { ServerFixtureLoader } from '../fixtureLoaders/ServerFixtureLoader.js';
import type { FixtureInputs } from '../serverInputs/createFixtureInputs.js';

const Decorator = ({ children }: DecoratorProps) => <main>{children}</main>;

async function renderFixture(
  fixture: unknown,
  fixtureProps: Record<string, unknown>,
  inputValues?: ServerInputValues
) {
  const { prelude } = await prerender(
    <ServerFixtureLoader
      moduleWrappers={{
        lazy: false,
        fixtures: {
          'fixture.js': { module: { default: fixture as ReactFixture } },
        },
        decorators: { 'decorator.js': { module: { default: Decorator } } },
      }}
      selectedFixtureId={{ path: 'fixture.js' }}
      fixtureProps={fixtureProps}
      inputValues={inputValues}
    />
  );
  return new Response(prelude).text();
}

it('renders async fixture with props on the server', async () => {
  const fixture = async ({ name }: { name: string }) => `Hello ${name}!`;
  const html = await renderFixture(fixture, { name: 'Maggie' });
  expect(html).toContain('<main>Hello Maggie!');
});

it('renders fixture with input values on the server', async () => {
  const fixture = async ({ inputs }: { inputs: FixtureInputs }) => {
    const values = [
      inputs.string('name', { defaultValue: 'Maggie' }),
      inputs.number('year', { defaultValue: 2026 }),
      inputs.boolean('desc', { defaultValue: false }),
      inputs.select('currency', { options: ['EUR', 'USD'] }),
    ];
    return values.join();
  };
  expect(await renderFixture(fixture, {})).toContain('Maggie,2026,false,EUR');
  expect(
    await renderFixture(
      fixture,
      {},
      { name: 'Bob', year: 2025, desc: true, currency: 'USD' }
    )
  ).toContain('Bob,2025,true,USD');
  // Values that don't fit
  expect(
    await renderFixture(
      fixture,
      {},
      { name: 1, year: '2025', desc: 'true', currency: 'GBP' }
    )
  ).toContain('Maggie,2026,false,EUR');
});
