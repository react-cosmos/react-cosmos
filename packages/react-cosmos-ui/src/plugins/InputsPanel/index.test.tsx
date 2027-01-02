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

it('changes and resets server inputs separately from client inputs', () => {
  const createState = (serverName: string, name: string) => ({
    serverInputs: createFsState(serverName, 'red').inputs,
    inputs: createFsState(name, 'red').inputs,
  });
  const fixtureState = createState('foo', 'foo');
  const { getAllByLabelText, unmount } = loadTestPlugins(fixtureState);

  // Server inputs are listed first
  const [serverInput] = getAllByLabelText('name');
  fireEvent.change(serverInput, { target: { value: 'bar' } });
  expect(fixtureState).toEqual(createState('bar', 'foo'));

  unmount();
  const { getByTitle: getNextByTitle } = loadTestPlugins(fixtureState);
  fireEvent.click(getNextByTitle('Reset to default values'));
  expect(fixtureState).toEqual(createState('foo', 'foo'));
});

it('only changes number inputs when the typed value is in range', () => {
  const createState = (year: number): FixtureState => ({
    serverInputs: {
      year: {
        type: 'number',
        min: 2020,
        defaultValue: 2026,
        currentValue: year,
      },
    },
  });
  const fixtureState = createState(2026);
  const { getByLabelText } = loadTestPlugins(fixtureState);
  const year = getByLabelText('year');

  fireEvent.change(year, { target: { value: '202' } });
  expect(year).toHaveValue('202');
  expect(fixtureState).toEqual(createState(2026));

  fireEvent.change(year, { target: { value: '2025' } });
  expect(fixtureState).toEqual(createState(2025));
});
