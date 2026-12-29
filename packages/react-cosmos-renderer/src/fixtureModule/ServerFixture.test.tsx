import { act, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import type {
  DecoratorProps,
  FixtureParamsState,
  FixtureState,
  ReactDecorator,
  ReactFixture,
  RendererResponse,
} from 'react-cosmos-core';
import type { FixtureParams } from '../fixtureParams/createFixtureParams.js';
import { useFixtureParams } from '../fixtureParams/useFixtureParams.js';
import { RendererProvider } from '../rendererConnect/RendererProvider.js';
import { createTestRendererConnect } from '../testHelpers/createTestRendererConnect.js';
import { FixtureModule } from './FixtureModule.js';

const rendererId = 'renderer';
const fixtureId = { path: 'one.js' };

const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

afterEach(() => {
  vi.unstubAllEnvs();
  warn.mockClear();
});

afterAll(() => warn.mockRestore());

function YearFixture({ params }: { params: FixtureParams }) {
  return `Year ${params.number('year', { defaultValue: 2026 })}`;
}

function createYear(currentValue: number): FixtureParamsState {
  return { year: { type: 'number', defaultValue: 2026, currentValue } };
}

class ErrorDecorator extends React.Component<DecoratorProps> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? 'Failed' : this.props.children;
  }
}

type Args = {
  editable?: boolean;
  fixtureParams?: {};
  decorators?: ReactDecorator[];
};
async function load(
  fixture: unknown,
  { editable = true, fixtureParams = {}, decorators = [] }: Args = {}
) {
  let responses: RendererResponse[] = [];
  const { rendererConnect, postRendererRequest } = createTestRendererConnect({
    onRendererResponse: response => (responses = [...responses, response]),
  });
  const setFixtureParams = vi.fn();
  const fixtureModule = { default: fixture as ReactFixture };
  const decoratorModules = decorators.map(d => ({ default: d }));

  await act(async () => {
    render(
      <RendererProvider
        rendererId={rendererId}
        rendererConnect={rendererConnect}
        locked={false}
        selectedFixture={null}
        selectFixture={() => {}}
        setFixtureParams={editable ? setFixtureParams : undefined}
        unselectFixture={() => {}}
        reloadRenderer={() => {}}
      >
        <FixtureModule
          fixtureModule={fixtureModule}
          decoratorModules={decoratorModules}
          globalDecorators={globalDecorators}
          fixtureId={fixtureId}
          fixtureParams={fixtureParams}
          renderKey={0}
          lazy={false}
          renderMessage={msg => msg}
        />
      </RendererProvider>
    );
  });
  return {
    setFixtureParams,
    getFixtureState: () =>
      responses.filter(r => r.type === 'fixtureStateChange').at(-1)?.payload
        .fixtureState,
    setFixtureState: (fixtureState: FixtureState) =>
      postRendererRequest({
        type: 'setFixtureState',
        payload: { rendererId, fixtureId, fixtureState },
      }),
  };
}

const globalDecorators = [ErrorDecorator];

it('adds declared params to the fixture state', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  const { getFixtureState } = await load(YearFixture, {
    fixtureParams: { year: 2025 },
  });
  expect(screen.getByText('Year 2025')).toBeInTheDocument();
  expect(getFixtureState()).toMatchObject({ params: createYear(2025) });
  expect(warn).not.toHaveBeenCalled();
});

it('requests params changed in the Cosmos UI', async () => {
  const { setFixtureParams, setFixtureState } = await load(YearFixture);
  await setFixtureState({ params: createYear(2024) });
  expect(setFixtureParams).toHaveBeenLastCalledWith(createYear(2024));
});

it('ignores equal fixture state', async () => {
  const { getFixtureState, setFixtureParams, setFixtureState } =
    await load(YearFixture);
  setFixtureParams.mockClear();
  await setFixtureState(structuredClone(getFixtureState()!));
  expect(setFixtureParams).not.toHaveBeenCalled();
});

it('adds params again when the fixture state is replaced', async () => {
  const { getFixtureState, setFixtureState } = await load(YearFixture);
  await act(() => setFixtureState({ viewport: {} }));
  expect(getFixtureState()).toMatchObject({
    viewport: {},
    params: createYear(2026),
  });
});

it('allows changing params when the fixture fails', async () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  function FailingFixture(props: { params: FixtureParams }) {
    YearFixture(props);
    throw new Error('failed');
  }
  const { getFixtureState, setFixtureParams, setFixtureState } =
    await load(FailingFixture);
  expect(screen.getByText('Failed')).toBeInTheDocument();
  expect(getFixtureState()).toMatchObject({ params: createYear(2026) });

  await setFixtureState({ params: createYear(2024) });
  expect(setFixtureParams).toHaveBeenLastCalledWith(createYear(2024));
  consoleError.mockRestore();
});

it('lets user decorators catch fixture errors', async () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  class UserDecorator extends ErrorDecorator {
    render() {
      return this.state.failed ? 'Handled' : this.props.children;
    }
  }
  const FailingFixture = () => {
    throw new Error('failed');
  };
  await load(FailingFixture, { decorators: [UserDecorator] });
  expect(screen.getByText('Handled')).toBeInTheDocument();
  consoleError.mockRestore();
});

it('renders node fixtures', async () => {
  await load(<p>Hello</p>);
  expect(screen.getByText('Hello')).toBeInTheDocument();
});

it('does not pass params to client fixtures', async () => {
  const ClientFixture = (props: {}) => Object.keys(props).join() || 'No props';
  const $$typeof = Symbol.for('react.client.reference');
  await load(Object.assign(ClientFixture, { $$typeof }));
  expect(screen.getByText('No props')).toBeInTheDocument();
});

it('does not pass params to fixtures rendered on the client', async () => {
  const Fixture = (props: {}) => Object.keys(props).join() || 'No props';
  render(
    <FixtureModule
      fixtureModule={{ default: Fixture }}
      decoratorModules={[]}
      fixtureId={fixtureId}
      renderKey={0}
      lazy={false}
      renderMessage={msg => msg}
    />
  );
  expect(screen.getByText('No props')).toBeInTheDocument();
});

it('explains why params are missing from the Cosmos UI', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  const { getFixtureState } = await load(YearFixture, { editable: false });
  expect(getFixtureState()).not.toHaveProperty('params');
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledWith(
    expect.stringMatching(/\(year\).*readSearchParams: true/)
  );
});

it('does not warn in production', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  await load(YearFixture, { editable: false });
  expect(warn).not.toHaveBeenCalled();
});

describe('useFixtureParams', () => {
  function Client({ change }: { change: {} }) {
    const [params, updateParams] = useFixtureParams();
    return (
      <button onClick={() => updateParams(change)}>
        {JSON.stringify(params)}
      </button>
    );
  }

  function createFixture(change = {}) {
    return ({ params }: { params: FixtureParams }) => {
      params.number('year', { defaultValue: 2026 });
      params.boolean('desc', { defaultValue: false });
      return (
        <React.Suspense>
          <Client change={change} />
        </React.Suspense>
      );
    };
  }

  const getButton = () => screen.getByRole('button');

  it('returns the latest values', async () => {
    const { setFixtureState } = await load(createFixture(), {
      fixtureParams: { year: 2025 },
    });
    expect(getButton()).toHaveTextContent('{"year":2025,"desc":false}');
    await setFixtureState({ params: createYear(2024) });
    expect(getButton()).toHaveTextContent('{"year":2024}');
  });

  it('changes params', async () => {
    const { setFixtureParams } = await load(createFixture({ desc: true }));
    fireEvent.click(getButton());
    expect(getButton()).toHaveTextContent('{"year":2026,"desc":true}');
    expect(setFixtureParams).toHaveBeenLastCalledWith({
      ...createYear(2026),
      desc: expect.objectContaining({
        currentValue: { type: 'primitive', data: true },
      }),
    });
  });

  it.each([{ desc: 'yes' }, { unknown: 1 }])(
    'ignores invalid change %o',
    async change => {
      await load(createFixture(change));
      fireEvent.click(getButton());
      expect(getButton()).toHaveTextContent('{"year":2026,"desc":false}');
      expect(warn).toHaveBeenCalledTimes(1);
    }
  );

  it('keeps default values when params are not editable', async () => {
    await load(createFixture({ desc: true }), { editable: false });
    fireEvent.click(getButton());
    expect(getButton()).toHaveTextContent('{"year":2026,"desc":false}');
  });

  it('returns no params outside of server fixtures', () => {
    render(<Client change={{}} />);
    expect(getButton()).toHaveTextContent('{}');
  });
});
