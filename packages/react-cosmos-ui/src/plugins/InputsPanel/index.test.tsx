import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import type { FixtureState, InputsFixtureState } from 'react-cosmos-core';
import { applyFixtureStateChange, fixtureStateByName } from 'react-cosmos-core';
import { loadPlugins, resetPlugins } from 'react-plugin';
import { ControlPanelRowSlot } from '../../slots/ControlPanelRowSlot.js';
import { mockStorage } from '../../testHelpers/pluginMocks.js';
import { register as registerSelectInput } from '../SelectInput/index.js';
import { register as registerStandardInput } from '../StandardInput/index.js';
import { register } from './index.js';

beforeEach(() => {
  register();
  registerSelectInput();
  registerStandardInput();
  mockStorage();
});

afterEach(resetPlugins);

function createInputs(name: string, color: string): InputsFixtureState {
  return {
    name: {
      type: 'standard',
      defaultValue: { type: 'primitive', data: 'foo' },
      currentValue: { type: 'primitive', data: name },
    },
    color: {
      type: 'select',
      options: ['red', 'blue'],
      defaultValue: 'red',
      currentValue: color,
    },
  };
}

function loadTestPlugins(inputs: InputsFixtureState) {
  const fixtureState: FixtureState = { inputs };
  loadPlugins();
  render(
    <ControlPanelRowSlot
      slotProps={{
        fixtureId: { path: 'foo.js' },
        getFixtureState: name => fixtureStateByName(fixtureState, name),
        setFixtureState: (name, change) => {
          fixtureState[name] = applyFixtureStateChange(
            fixtureStateByName(fixtureState, name),
            change
          );
        },
      }}
      plugOrder={[]}
    />
  );
  return fixtureState;
}

it('only changes the edited input', () => {
  const fixtureState = loadTestPlugins(createInputs('foo', 'red'));

  fireEvent.change(screen.getByLabelText('name'), { target: { value: 'bar' } });
  expect(fixtureState.inputs).toEqual(createInputs('bar', 'red'));

  // The panel hasn't rendered again, so this also checks that the previous
  // change isn't lost
  fireEvent.change(screen.getByLabelText('color'), {
    target: { value: 'blue' },
  });
  expect(fixtureState.inputs).toEqual(createInputs('bar', 'blue'));
});

it('resets all inputs', () => {
  const fixtureState = loadTestPlugins(createInputs('bar', 'blue'));

  fireEvent.click(screen.getByTitle('Reset to default values'));
  expect(fixtureState.inputs).toEqual(createInputs('foo', 'red'));
});
