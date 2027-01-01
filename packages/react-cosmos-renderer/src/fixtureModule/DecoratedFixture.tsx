import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type {
  ReactDecorator,
  ReactDecoratorModule,
  ReactFixture,
} from 'react-cosmos-core';
import { decorateFixture } from './decorateFixture.js';

type Props = {
  fixture: ReactFixture;
  fixtureOptions: {};
  renderFixtureNode: (fixture: ReactFixture) => ReactNode;
  userDecoratorModules: ReactDecoratorModule[];
  globalDecorators?: ReactDecorator[];
};
export function DecoratedFixture({
  fixture,
  fixtureOptions,
  renderFixtureNode,
  userDecoratorModules,
  globalDecorators = noDecorators,
}: Props) {
  return useMemo(() => {
    const decorators = [
      ...globalDecorators,
      ...userDecoratorModules.map(m => m.default).flat(),
    ];
    return decorateFixture(
      renderFixtureNode(fixture),
      fixtureOptions,
      decorators
    );
  }, [
    fixture,
    fixtureOptions,
    globalDecorators,
    renderFixtureNode,
    userDecoratorModules,
  ]);
}

const noDecorators: ReactDecorator[] = [];
