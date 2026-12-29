import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import type { FixtureState } from 'react-cosmos-core';
import { applyFixtureStateChange, fixtureStateByName } from 'react-cosmos-core';
import { loadPlugins, resetPlugins } from 'react-plugin';
import { ControlPanelRowSlot } from '../../slots/ControlPanelRowSlot.js';
import { mockStorage } from '../../testHelpers/pluginMocks.js';
import { register as registerNumberInput } from '../NumberInput/index.js';
import { register as registerSelectInput } from '../SelectInput/index.js';
import { register as registerStandardInput } from '../StandardInput/index.js';
import { register } from './index.js';

beforeEach(() => {
  register();
  registerNumberInput();
  registerSelectInput();
  registerStandardInput();
  mockStorage();
});

afterEach(resetPlugins);

function createFsState(name: string, color: string): FixtureState {
  return {
    inputs: {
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
    },
  };
}

function loadTestPlugins(fixtureState: FixtureState) {
  loadPlugins();
  return render(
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
}

it('only changes the edited input', () => {
  const fixtureState = createFsState('foo', 'red');
  const { getByLabelText } = loadTestPlugins(fixtureState);

  fireEvent.change(getByLabelText('name'), { target: { value: 'bar' } });
  expect(fixtureState).toEqual(createFsState('bar', 'red'));

  // The panel hasn't rendered again, so this also checks that the previous
  // change isn't lost
  fireEvent.change(getByLabelText('color'), { target: { value: 'blue' } });
  expect(fixtureState).toEqual(createFsState('bar', 'blue'));
});

it('resets all inputs', () => {
  const fixtureState = createFsState('bar', 'blue');
  const { getByTitle } = loadTestPlugins(fixtureState);

  fireEvent.click(getByTitle('Reset to default values'));
  expect(fixtureState).toEqual(createFsState('foo', 'red'));
});

it('only changes params to numbers in range', () => {
  const createParams = (currentValue: number): FixtureState => ({
    params: {
      year: { type: 'number', min: 2020, defaultValue: 2026, currentValue },
    },
  });
  const fixtureState = createParams(2026);
  const { getByText, getByLabelText } = loadTestPlugins(fixtureState);
  getByText('Params');

  fireEvent.change(getByLabelText('year'), { target: { value: '202' } });
  expect(getByLabelText('year')).toHaveValue('202');
  expect(fixtureState).toEqual(createParams(2026));

  fireEvent.change(getByLabelText('year'), { target: { value: '2025' } });
  expect(fixtureState).toEqual(createParams(2025));
});
