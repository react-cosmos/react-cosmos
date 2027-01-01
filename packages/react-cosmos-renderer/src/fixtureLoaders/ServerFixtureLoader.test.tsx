import { render, screen } from '@testing-library/react';
import React from 'react';
import type { ReactFixture, UserModuleWrappers } from 'react-cosmos-core';
import { ServerFixtureLoader } from './ServerFixtureLoader.js';

// Async components only work on the server
vi.mock('../moduleLoaders/AsyncModuleLoader.js', async () => {
  const { StaticModuleLoader } =
    await import('../moduleLoaders/StaticModuleLoader.js');
  return {
    AsyncModuleLoader: ({ moduleWrappers, ...props }: any) => (
      <StaticModuleLoader
        {...props}
        fixtureWrapper={moduleWrappers.fixtures[props.fixturePath]}
        decorators={moduleWrappers.decorators}
      />
    ),
  };
});

it('passes fixture props to the fixture', () => {
  const Fixture = ({ name }: { name: string }) => `Hello ${name}`;
  const moduleWrappers: UserModuleWrappers = {
    lazy: false,
    fixtures: { 'one.js': { module: { default: Fixture as ReactFixture } } },
    decorators: {},
  };

  render(
    <ServerFixtureLoader
      moduleWrappers={moduleWrappers}
      selectedFixtureId={{ path: 'one.js' }}
      fixtureProps={{ name: 'Maggie' }}
    />
  );
  expect(screen.getByText('Hello Maggie')).toBeInTheDocument();
});
