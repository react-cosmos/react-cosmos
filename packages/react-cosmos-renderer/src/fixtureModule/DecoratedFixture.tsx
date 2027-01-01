import React, { useMemo } from 'react';
import type {
  ReactDecorator,
  ReactDecoratorModule,
  ReactFixture,
} from 'react-cosmos-core';
import { decorateFixture } from './decorateFixture.js';

type Props = {
  fixture: ReactFixture;
  fixtureOptions: {};
  renderFixture: (fixture: ReactFixture) => React.ReactNode;
  userDecoratorModules: ReactDecoratorModule[];
  globalDecorators?: ReactDecorator[];
};
export function DecoratedFixture({
  fixture,
  fixtureOptions,
  renderFixture,
  userDecoratorModules,
  globalDecorators = noDecorators,
}: Props) {
  return useMemo(() => {
    const decorators = [
      ...globalDecorators,
      ...userDecoratorModules.map(m => m.default).flat(),
    ];
    return decorateFixture(renderFixture(fixture), fixtureOptions, decorators);
  }, [
    fixture,
    fixtureOptions,
    renderFixture,
    globalDecorators,
    userDecoratorModules,
  ]);
}

const noDecorators: ReactDecorator[] = [];
