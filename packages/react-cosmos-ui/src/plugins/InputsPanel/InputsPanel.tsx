import React from 'react';
import type { InputFixtureState, InputsFixtureState } from 'react-cosmos-core';
import { isEqual, mapValues } from 'react-cosmos-core';
import { IconButton32 } from '../../components/buttons/index.js';
import { RotateCcwIcon } from '../../components/icons/index.js';
import {
  SidePanelActions,
  SidePanelBody,
  SidePanelContainer,
  SidePanelHeader,
  SidePanelTitle,
} from '../../components/SidePanel.js';
import { InputsActionSlot } from '../../slots/InputsActionSlot.js';
import { InputSlot } from '../../slots/InputSlot.js';

type Props = {
  fixtureState: InputsFixtureState | undefined;
  actionOrder: string[];
  onInputsChange: (changedInputs: InputsFixtureState) => void;
};

export function InputsPanel({
  fixtureState,
  actionOrder,
  onInputsChange,
}: Props) {
  const inputs = fixtureState ?? {};
  if (Object.keys(inputs).length === 0) return null;

  return (
    <SidePanelContainer>
      <SidePanelHeader>
        <SidePanelTitle label="Inputs" />
        <SidePanelActions>
          <IconButton32
            title="Reset to default values"
            icon={<RotateCcwIcon />}
            disabled={areInputsUnchanged(inputs)}
            onClick={() => onInputsChange(mapValues(inputs, resetInput))}
          />
          <InputsActionSlot slotProps={{ inputs }} plugOrder={actionOrder} />
        </SidePanelActions>
      </SidePanelHeader>
      <SidePanelBody>
        {Object.keys(inputs).map(inputName => (
          <InputSlot
            key={inputName}
            slotProps={{
              inputName,
              input: inputs[inputName],
              onInputChange: input => onInputsChange({ [inputName]: input }),
            }}
          />
        ))}
      </SidePanelBody>
    </SidePanelContainer>
  );
}

function areInputsUnchanged(inputs: InputsFixtureState) {
  return Object.keys(inputs).every(inputName =>
    isEqual(inputs[inputName].currentValue, inputs[inputName].defaultValue)
  );
}

function resetInput<TInput extends InputFixtureState>(input: TInput) {
  return { ...input, currentValue: input.defaultValue };
}
