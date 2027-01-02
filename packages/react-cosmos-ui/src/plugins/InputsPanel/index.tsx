import React, { useCallback } from 'react';
import type { InputsFixtureState } from 'react-cosmos-core';
import { createPlugin } from 'react-plugin';
import type { ControlPanelRowSlotProps } from '../../slots/ControlPanelRowSlot.js';
import type { InputsStateName } from './InputsPanel.js';
import { InputsPanel } from './InputsPanel.js';
import type { InputsPanelSpec } from './spec.js';

const { namedPlug, register } = createPlugin<InputsPanelSpec>({
  name: 'inputsPanel',
  defaultConfig: {
    actionOrder: [],
  },
});

namedPlug<ControlPanelRowSlotProps>(
  'controlPanelRow',
  'inputs',
  ({ pluginContext, slotProps }) => {
    const { actionOrder } = pluginContext.getConfig();
    const { getFixtureState, setFixtureState } = slotProps;

    const onInputsChange = useCallback(
      (name: InputsStateName, changedInputs: InputsFixtureState) =>
        setFixtureState<InputsFixtureState>(name, prevInputs => ({
          ...prevInputs,
          ...changedInputs,
        })),
      [setFixtureState]
    );

    return (
      <InputsPanel
        serverInputs={getFixtureState('serverInputs')}
        inputs={getFixtureState('inputs')}
        actionOrder={actionOrder}
        onInputsChange={onInputsChange}
      />
    );
  }
);

export { register };

if (process.env.NODE_ENV !== 'test') register();
