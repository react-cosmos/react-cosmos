import React from 'react';
import type { ServerInputsFixtureState } from 'react-cosmos-core';

export const DeclaredInputsContext =
  React.createContext<Promise<ServerInputsFixtureState> | null>(null);
