import { createContext } from 'react';
import type { ServerInputsFixtureState } from 'react-cosmos-core';

export const DeclaredInputsContext =
  createContext<Promise<ServerInputsFixtureState> | null>(null);
