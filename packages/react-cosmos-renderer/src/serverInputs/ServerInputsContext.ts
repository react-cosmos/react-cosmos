import { createContext } from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';

export type ServerInputsContextValue = {
  incomingInputs: InputsFixtureState;
  editable: boolean;
};

export const ServerInputsContext = createContext<ServerInputsContextValue>({
  incomingInputs: {},
  editable: false,
});
