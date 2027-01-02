import React from 'react';
import type { DecoratorProps, ReactFixture } from 'react-cosmos-core';
import { prerender } from 'react-dom/static';
import { ServerFixtureLoader } from '../fixtureLoaders/ServerFixtureLoader.js';

const Fixture = async ({ name }: { name: string }) => `Hello ${name}!`;
const Decorator = ({ children }: DecoratorProps) => <main>{children}</main>;

it('renders async fixture with props on the server', async () => {
  const { prelude } = await prerender(
    <ServerFixtureLoader
      moduleWrappers={{
        lazy: false,
        fixtures: {
          'fixture.js': { module: { default: Fixture as ReactFixture } },
        },
        decorators: { 'decorator.js': { module: { default: Decorator } } },
      }}
      selectedFixtureId={{ path: 'fixture.js' }}
      fixtureProps={{ name: 'Maggie' }}
    />
  );
  const html = await new Response(prelude).text();
  expect(html).toContain('<main>Hello Maggie!');
});
