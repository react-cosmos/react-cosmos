import { act, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import type { ReactFixture, RendererResponse } from 'react-cosmos-core';
import { DecoratedFixture } from '../fixtureModule/DecoratedFixture.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';
import { createTestRendererConnect } from '../testHelpers/createTestRendererConnect.js';
import type { FixtureParams } from './createFixtureParams.js';
import { useFixtureParams } from './useFixtureParams.js';

const rendererId = 'renderer';
const fixtureId = { path: 'one.js' };
const fixtureParams = { year: 2025 };
const fixtureOptions = {};
const userDecoratorModules: [] = [];

function Client({ change }: { change: {} }) {
  const [params, updateParams] = useFixtureParams();
  return (
    <button onClick={() => updateParams(change)}>
      {JSON.stringify(params)}
    </button>
  );
}

async function load(change = {}) {
  let responses: RendererResponse[] = [];
  const { rendererConnect, postRendererRequest } = createTestRendererConnect({
    onRendererResponse: response => (responses = [...responses, response]),
  });
  function Fixture({ params }: { params: FixtureParams }) {
    params.number('year', { defaultValue: 2026 });
    params.boolean('desc', { defaultValue: false });
    return (
      <React.Suspense>
        <Client change={change} />
      </React.Suspense>
    );
  }
  function Renderer({ children }: { children: React.ReactNode }) {
    const context = React.useContext(RendererContext);
    return (
      <RendererContext.Provider
        value={{
          ...context,
          rendererId,
          rendererConnect,
          setFixtureParams: () => {},
        }}
      >
        {children}
      </RendererContext.Provider>
    );
  }
  await act(async () => {
    render(
      <Renderer>
        <DecoratedFixture
          fixtureId={fixtureId}
          fixture={Fixture as ReactFixture}
          fixtureOptions={fixtureOptions}
          fixtureParams={fixtureParams}
          userDecoratorModules={userDecoratorModules}
        />
      </Renderer>
    );
  });
  return { postRendererRequest, getResponses: () => responses };
}

const getButton = () => screen.getByRole('button');

it('returns all params and the latest requested values', async () => {
  const { postRendererRequest } = await load();
  expect(getButton()).toHaveTextContent('{"year":2025,"desc":false}');

  await postRendererRequest({
    type: 'setFixtureParams',
    payload: { rendererId, fixtureId, fixtureParams: { desc: true } },
  });
  expect(getButton()).toHaveTextContent('{"year":2026,"desc":true}');
});

it('requests changed params', async () => {
  const { getResponses } = await load({ desc: true });
  fireEvent.click(getButton());
  expect(getResponses()).toContainEqual({
    type: 'updateFixtureParams',
    payload: { rendererId, fixtureId, fixtureParams: { desc: true } },
  });
});

it.each([{ desc: 'yes' }, { unknown: 1 }])(
  'warns about invalid change %o',
  async change => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await load(change);
    fireEvent.click(getButton());
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  }
);

it('returns no params outside of server fixtures', () => {
  render(<Client change={{}} />);
  expect(getButton()).toHaveTextContent('{}');
});
