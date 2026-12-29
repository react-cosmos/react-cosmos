import React from 'react';
import { createPlugin } from 'react-plugin';
import type { ControlPanelRowSlotProps } from '../../slots/ControlPanelRowSlot.js';
import { InputsPanel } from '../InputsPanel/InputsPanel.js';
import type { RendererCoreSpec } from '../RendererCore/spec.js';
import type { FixtureParamsPanelSpec } from './spec.js';

const { namedPlug, register } = createPlugin<FixtureParamsPanelSpec>({
  name: 'fixtureParamsPanel',
});

namedPlug<ControlPanelRowSlotProps>(
  'controlPanelRow',
  'params',
  ({ pluginContext }) => {
    const rendererCore =
      pluginContext.getMethodsOf<RendererCoreSpec>('rendererCore');
    return (
      <InputsPanel
        title="Params"
        fixtureState={rendererCore.getFixtureParams()}
        actionOrder={[]}
        onInputsChange={changedParams =>
          rendererCore.setFixtureParams(prevParams => ({
            ...prevParams,
            ...changedParams,
          }))
        }
      />
    );
  }
);

export { register };

if (process.env.NODE_ENV !== 'test') register();
