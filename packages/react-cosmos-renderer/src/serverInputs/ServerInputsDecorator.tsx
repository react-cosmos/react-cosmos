import React from 'react';
import type { DecoratorProps } from 'react-cosmos-core';
import { ServerInputsRequester } from './ServerInputsRequester.js';

// This has to be the outermost decorator, to keep requesting changed inputs when
// another decorator catches a fixture error or hides the fixture
export function ServerInputsDecorator({ children }: DecoratorProps) {
  return (
    <>
      <ServerInputsRequester />
      {children}
    </>
  );
}
