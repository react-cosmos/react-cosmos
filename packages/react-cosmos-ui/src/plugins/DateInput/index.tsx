import React, { useCallback } from 'react';
import type { DateInputFixtureState } from 'react-cosmos-core';
import { createPlugin } from 'react-plugin';
import { ValueInputContainer } from '../../components/ValueInputTree/ValueInput/shared.js';
import type { InputSlotProps } from '../../slots/InputSlot.js';
import { DateValueInput } from './DateValueInput.js';
import type { DateInputSpec } from './spec.js';

const { plug, register } = createPlugin<DateInputSpec>({
  name: 'dateInput',
});

plug<InputSlotProps<DateInputFixtureState>>('input-date', ({ slotProps }) => {
  const { inputName, input, onInputChange } = slotProps;

  const handleChange = useCallback(
    (currentValue: string) => onInputChange({ ...input, currentValue }),
    [input, onInputChange]
  );

  return (
    <ValueInputContainer>
      <DateValueInput
        id={`date-${inputName}`}
        name={inputName}
        data={input.currentValue}
        minValue={input.min}
        maxValue={input.max}
        onChange={handleChange}
      />
    </ValueInputContainer>
  );
});

export { register };

if (process.env.NODE_ENV !== 'test') register();
