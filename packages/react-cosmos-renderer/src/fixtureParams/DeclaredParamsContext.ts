import React from 'react';
import type { FixtureParamsState } from 'react-cosmos-core';

export const DeclaredParamsContext =
  React.createContext<Promise<FixtureParamsState> | null>(null);
