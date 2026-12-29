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

export type InputsStateName = 'serverInputs' | 'inputs';

type OnInputsChange = (
  name: InputsStateName,
  changedInputs: InputsFixtureState
) => void;

type Props = {
  serverInputs?: InputsFixtureState;
  inputs?: InputsFixtureState;
  actionOrder: string[];
  onInputsChange: OnInputsChange;
};

export function InputsPanel({
  serverInputs = {},
  inputs = {},
  actionOrder,
  onInputsChange,
}: Props) {
  const allInputs = { ...serverInputs, ...inputs };
  if (Object.keys(allInputs).length === 0) return null;

  const renderInputs = (
    stateName: InputsStateName,
    inputsState: InputsFixtureState
  ) =>
    Object.keys(inputsState).map(inputName => (
      <InputsPanelItem
        key={`${stateName}-${inputName}`}
        stateName={stateName}
        inputName={inputName}
        input={inputsState[inputName]}
        onInputsChange={onInputsChange}
      />
    ));

  const onReset = () => {
    if (!areInputsUnchanged(serverInputs))
      onInputsChange('serverInputs', mapValues(serverInputs, resetInput));
    if (!areInputsUnchanged(inputs))
      onInputsChange('inputs', mapValues(inputs, resetInput));
  };

  return (
    <SidePanelContainer>
      <SidePanelHeader>
        <SidePanelTitle label="Inputs" />
        <SidePanelActions>
          <IconButton32
            title="Reset to default values"
            icon={<RotateCcwIcon />}
            disabled={
              areInputsUnchanged(serverInputs) && areInputsUnchanged(inputs)
            }
            onClick={onReset}
          />
          <InputsActionSlot
            slotProps={{ inputs: allInputs }}
            plugOrder={actionOrder}
          />
        </SidePanelActions>
      </SidePanelHeader>
      <SidePanelBody>
        {renderInputs('serverInputs', serverInputs)}
        {renderInputs('inputs', inputs)}
      </SidePanelBody>
    </SidePanelContainer>
  );
}

type InputsPanelItemProps = {
  stateName: InputsStateName;
  inputName: string;
  input: InputFixtureState;
  onInputsChange: OnInputsChange;
};

function InputsPanelItem({
  stateName,
  inputName,
  input,
  onInputsChange,
}: InputsPanelItemProps) {
  // Lets ValueInputTree skip rendering when another input changes
  const onInputChange = React.useCallback(
    (changedInput: InputFixtureState) =>
      onInputsChange(stateName, { [inputName]: changedInput }),
    [inputName, onInputsChange, stateName]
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
