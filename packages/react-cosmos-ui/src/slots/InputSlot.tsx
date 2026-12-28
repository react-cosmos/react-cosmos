import React from 'react';
import type { InputFixtureState } from 'react-cosmos-core';
import { Slot } from 'react-plugin';

export type InputSlotProps<T extends InputFixtureState> = {
  inputName: string;
  input: T;
  onInputChange: (input: T) => void;
};

type Props<T extends InputFixtureState> = {
  slotProps: InputSlotProps<T>;
};

export function InputSlot<T extends InputFixtureState>({
  slotProps,
}: Props<T>) {
  return <Slot name={`input-${slotProps.input.type}`} slotProps={slotProps} />;
}
