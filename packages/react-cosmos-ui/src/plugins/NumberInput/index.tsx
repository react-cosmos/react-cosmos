import React from 'react';
import type { NumberInputFixtureState } from 'react-cosmos-core';
import { createPlugin } from 'react-plugin';
import { NumberValueInput } from '../../components/ValueInputTree/ValueInput/NumberValueInput.js';
import { ValueInputContainer } from '../../components/ValueInputTree/ValueInput/shared.js';
import type { InputSlotProps } from '../../slots/InputSlot.js';
import type { NumberInputSpec } from './spec.js';

const { plug, register } = createPlugin<NumberInputSpec>({
  name: 'numberInput',
});

plug<InputSlotProps<NumberInputFixtureState>>(
  'input-number',
  ({ slotProps }) => {
    const { inputName, input, onFixtureStateChange } = slotProps;

    const handleChange = React.useCallback(
      (currentValue: number) =>
        onFixtureStateChange(prevFs => ({
          ...prevFs,
          [inputName]: { ...input, currentValue },
        })),
      [input, inputName, onFixtureStateChange]
    );

    return (
      <ValueInputContainer>
        <NumberValueInput
          id={`number-${inputName}`}
          name={inputName}
          data={input.currentValue}
          minValue={input.min}
          maxValue={input.max}
          onChange={handleChange}
        />
      </ValueInputContainer>
    );
  }
);

export { register };

if (process.env.NODE_ENV !== 'test') register();
