import React, { useCallback } from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';
import { createPlugin } from 'react-plugin';
import type { ControlPanelRowSlotProps } from '../../slots/ControlPanelRowSlot.js';
import { InputsPanel } from './InputsPanel.js';
import type { InputsPanelSpec } from './spec.js';

const { namedPlug, register } = createPlugin<InputsPanelSpec>({
  name: 'inputsPanel',
  defaultConfig: {
    actionOrder: [],
  },
});

plugPanel('inputs', 'Inputs');
plugPanel('params', 'Params');

function plugPanel(name: 'inputs' | 'params', title: string) {
  namedPlug<ControlPanelRowSlotProps>(
    'controlPanelRow',
    name,
    ({ pluginContext, slotProps }) => {
      const { actionOrder } = pluginContext.getConfig();
      const { getFixtureState, setFixtureState } = slotProps;

      const fixtureState = getFixtureState<InputsFixtureState>(name);
      const onInputsChange = useCallback(
        (changedInputs: InputsFixtureState) =>
          setFixtureState<InputsFixtureState>(name, prevInputs => ({
            ...prevInputs,
            ...changedInputs,
          })),
        [setFixtureState]
      );

      return (
        <InputsPanel
          title={title}
          fixtureState={fixtureState}
          actionOrder={actionOrder}
          onInputsChange={onInputsChange}
        />
      );
    }
  );
}

export { register };

if (process.env.NODE_ENV !== 'test') register();
