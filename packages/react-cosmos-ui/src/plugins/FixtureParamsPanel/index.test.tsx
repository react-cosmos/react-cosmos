import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import { loadPlugins, resetPlugins } from 'react-plugin';
import { ControlPanelRowSlot } from '../../slots/ControlPanelRowSlot.js';
import { mockRendererCore } from '../../testHelpers/pluginMocks.js';
import { register as registerNumberInput } from '../NumberInput/index.js';
import { register } from './index.js';

beforeEach(() => {
  register();
  registerNumberInput();
});

afterEach(resetPlugins);

it('sets the changed param', () => {
  const { setFixtureParams } = mockRendererCore({
    getDeclaredParams: () => ({
      year: { type: 'number', defaultValue: 2026, currentValue: 2026 },
      month: { type: 'number', defaultValue: 1, currentValue: 1 },
    }),
  });
  loadPlugins();
  const { getByLabelText } = render(
    <ControlPanelRowSlot
      slotProps={{
        fixtureId: { path: 'foo.js' },
        getFixtureState: () => undefined,
        setFixtureState: () => {},
      }}
      plugOrder={[]}
    />
  );

  fireEvent.change(getByLabelText('year'), { target: { value: '2025' } });
  expect(setFixtureParams).toHaveBeenCalledWith(expect.any(Object), {
    year: 2025,
  });
});

it('only sets numbers in range while typing', () => {
  const { setFixtureParams } = mockRendererCore({
    getDeclaredParams: () => ({
      year: {
        type: 'number',
        min: 2020,
        defaultValue: 2026,
        currentValue: 2026,
      },
    }),
  });
  loadPlugins();
  const { getByLabelText } = render(
    <ControlPanelRowSlot
      slotProps={{
        fixtureId: { path: 'foo.js' },
        getFixtureState: () => undefined,
        setFixtureState: () => {},
      }}
      plugOrder={[]}
    />
  );
  fireEvent.change(getByLabelText('year'), { target: { value: '202' } });
  expect(getByLabelText('year')).toHaveValue('202');
  expect(setFixtureParams).not.toHaveBeenCalled();
});
