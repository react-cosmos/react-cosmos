import React, { useState } from 'react';
import styled from 'styled-components';
import {
  Label,
  ValueDataContainer,
} from '../../components/ValueInputTree/ValueInput/shared.js';
import { blue, grey248, grey8, lightBlue } from '../../style/colors.js';

type Props = {
  id: string;
  name: string;
  data: string;
  minValue?: string;
  maxValue?: string;
  onChange: (data: string) => unknown;
};

export function DateValueInput({
  id,
  name,
  data,
  minValue,
  maxValue,
  onChange,
}: Props) {
  // Dates are only propagated to the parent component once they're valid
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <>
      <Label title={name} htmlFor={id}>
        {name}
      </Label>
      <ValueDataContainer>
        <Input
          id={id}
          type="date"
          // Typing a year goes through years like 0002 and 0020
          min={minValue ?? '1000-01-01'}
          max={maxValue}
          value={draft ?? data}
          // Prevent password managers from adding a menu to this input
          data-1p-ignore
          data-lpignore="true"
          onChange={e => {
            const { value, validity } = e.currentTarget;
            setDraft(value);
            if (value && validity.valid) onChange(value);
          }}
          onBlur={() => setDraft(null)}
        />
      </ValueDataContainer>
    </>
  );
}

const Input = styled.input`
  box-sizing: border-box;
  height: 24px;
  padding: 0 5px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: ${lightBlue};
  color-scheme: dark;
  font-family: inherit;
  font-size: 14px;
  outline: none;

  &:focus {
    background: ${grey8};
    color: ${grey248};
    box-shadow: 0 0 0.5px 1px ${blue};
  }
`;
