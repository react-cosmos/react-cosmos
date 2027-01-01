import type { ComponentType, ReactNode } from 'react';
import type {
  ServerInputsFixtureState,
  ServerInputValues,
} from 'react-cosmos-core';
import { createFixtureInputs } from './createFixtureInputs.js';

type Props = {
  Component: ComponentType;
  fixtureProps?: Record<string, unknown>;
  inputValues: ServerInputValues;
  declareInputs: (inputs: ServerInputsFixtureState) => void;
};

// The fixture function is called directly, instead of being rendered as an
// element, to know when it's done declaring inputs.
export function FixtureWithInputs({
  Component,
  fixtureProps,
  inputValues,
  declareInputs,
}: Props) {
  const fixture = Component as (props: {}) => ReactNode;
  // React calls the fixture again after it suspends, which declares inputs again
  const { inputs, finish } = createFixtureInputs(inputValues);
  const onFinish = () => declareInputs(finish());
  try {
    const node = fixture({ ...fixtureProps, inputs });
    // Inputs are also declared when the fixture fails. The failure can be caused
    // by an input value, which the user has to be able to change.
    Promise.resolve(node).then(onFinish, onFinish);
    return node;
  } catch (err) {
    onFinish();
    throw err;
  }
}
