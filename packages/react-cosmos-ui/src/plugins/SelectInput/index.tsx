import React from 'react';
import type { SelectInputFixtureState } from 'react-cosmos-core';
import { createPlugin } from 'react-plugin';
import type { InputSlotProps } from '../../slots/InputSlot.js';
import { SelectValueInput } from './SelectValueInput.js';
import type { SelectInputSpec } from './spec.js';

const { plug, register } = createPlugin<SelectInputSpec>({
  name: 'selectInput',
});

type SelectInputSlotProps = InputSlotProps<SelectInputFixtureState>;

plug<SelectInputSlotProps>('input-select', ({ slotProps }) => {
  const { inputName, input, onInputChange } = slotProps;

  return (
    <SelectValueInput
      key={inputName}
      name={inputName}
      input={input}
      onChange={onInputChange}
    />
  );
});

export { register };

if (process.env.NODE_ENV !== 'test') register();
