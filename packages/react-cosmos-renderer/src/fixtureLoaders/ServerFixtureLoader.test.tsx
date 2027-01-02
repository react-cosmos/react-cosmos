import React from 'react';
import type {
  DecoratorProps,
  ReactFixture,
  ServerInputValues,
} from 'react-cosmos-core';
import { prerender } from 'react-dom/static';
import type { ServerFixtureProps } from '../serverInputs/createFixtureInputsApi.js';
import { ServerFixtureLoader } from './ServerFixtureLoader.js';

const Decorator = ({ children }: DecoratorProps) => <main>{children}</main>;

async function renderFixture(
  fixture: ReactFixture,
  inputValues?: ServerInputValues
) {
  const { prelude } = await prerender(
    <ServerFixtureLoader
      moduleWrappers={{
        lazy: false,
        fixtures: { 'fixture.js': { module: { default: fixture } } },
        decorators: { 'decorator.js': { module: { default: Decorator } } },
      }}
      selectedFixtureId={{ path: 'fixture.js' }}
      inputValues={inputValues}
    />
  );
  return new Response(prelude).text();
}

it('renders async fixture with input values on the server', async () => {
  const fixture = async ({ inputs }: ServerFixtureProps) => {
    const name = inputs.string('name', { defaultValue: 'Maggie' });
    return `Hello ${name}!`;
  };
  const Fixture = fixture as unknown as ReactFixture;
  expect(await renderFixture(Fixture)).toContain('<main>Hello Maggie!');
  expect(await renderFixture(Fixture, { name: 'Bob' })).toContain(
    '<main>Hello Bob!'
  );
});
