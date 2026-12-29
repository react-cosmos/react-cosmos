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
  title?: string;
  fixtureState: InputsFixtureState | undefined;
  actionOrder: string[];
  onInputsChange: (changedInputs: InputsFixtureState) => void;
};

export function InputsPanel({
  title = 'Inputs',
  fixtureState,
  actionOrder,
  onInputsChange,
}: Props) {
  const inputs = fixtureState ?? {};
  if (Object.keys(inputs).length === 0) return null;

  return (
    <SidePanelContainer>
      <SidePanelHeader>
        <SidePanelTitle label={title} />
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
          <InputsPanelItem
            key={inputName}
            inputName={inputName}
            input={inputs[inputName]}
            onInputsChange={onInputsChange}
          />
        ))}
      </SidePanelBody>
    </SidePanelContainer>
  );
}

type InputsPanelItemProps = {
  inputName: string;
  input: InputFixtureState;
  onInputsChange: (changedInputs: InputsFixtureState) => void;
};

function InputsPanelItem({
  inputName,
  input,
  onInputsChange,
}: InputsPanelItemProps) {
  // Lets ValueInputTree skip rendering when another input changes
  const onInputChange = React.useCallback(
    (changedInput: InputFixtureState) =>
      onInputsChange({ [inputName]: changedInput }),
    [inputName, onInputsChange]
  );
  return <InputSlot slotProps={{ inputName, input, onInputChange }} />;
}

function areInputsUnchanged(inputs: InputsFixtureState) {
  return Object.keys(inputs).every(inputName =>
    isEqual(inputs[inputName].currentValue, inputs[inputName].defaultValue)
  );
}

function resetInput<TInput extends InputFixtureState>(input: TInput) {
  return { ...input, currentValue: input.defaultValue };
}
