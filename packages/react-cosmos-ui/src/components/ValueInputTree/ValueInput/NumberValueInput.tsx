import React from 'react';
import { blue, grey248, grey8 } from '../../../style/colors.js';
import { NumberInput } from '../../inputs/NumberInput.js';
import { Label, ValueDataContainer } from './shared.js';

type Props = {
  id: string;
  name: string;
  data: number;
  minValue?: number;
  maxValue?: number;
  onChange: (newValue: number) => unknown;
};

export function NumberValueInput({
  id,
  name,
  data,
  minValue,
  maxValue,
  onChange,
}: Props) {
  return (
    <>
      <Label title={name} htmlFor={id}>
        {name}
      </Label>
      <ValueDataContainer>
        <NumberInput
          id={id}
          value={data}
          minValue={minValue}
          maxValue={maxValue}
          styles={{
            focusedColor: grey248,
            focusedBg: grey8,
            focusedBoxShadow: `0 0 0.5px 1px ${blue}`,
          }}
          onChange={onChange}
        />
      </ValueDataContainer>
    </>
  );
}
