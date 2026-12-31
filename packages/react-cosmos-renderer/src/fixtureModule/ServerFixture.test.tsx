import { act, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import type {
  DecoratorProps,
  ServerInputsFixtureState,
  FixtureState,
  ReactDecorator,
  ReactFixture,
  RendererResponse,
} from 'react-cosmos-core';
import { RendererProvider } from '../rendererConnect/RendererProvider.js';
import type { FixtureInputs } from '../serverInputs/createFixtureInputs.js';
import { useServerInputs } from '../serverInputs/useServerInputs.js';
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

function YearFixture({ inputs }: { inputs: FixtureInputs }) {
  return `Year ${inputs.number('year', { defaultValue: 2026 })}`;
}

function createYear(currentValue: number): ServerInputsFixtureState {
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
  inputValues?: {};
  decorators?: ReactDecorator[];
  initialFixtureState?: FixtureState;
};
async function load(
  fixture: unknown,
  {
    editable = true,
    inputValues = {},
    decorators = [],
    initialFixtureState,
  }: Args = {}
) {
  let responses: RendererResponse[] = [];
  const { rendererConnect, postRendererRequest } = createTestRendererConnect({
    onRendererResponse: response => (responses = [...responses, response]),
  });
  const setServerInputs = vi.fn();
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
        setServerInputs={editable ? setServerInputs : undefined}
        unselectFixture={() => {}}
        reloadRenderer={() => {}}
      >
        <FixtureModule
          fixtureModule={fixtureModule}
          decoratorModules={decoratorModules}
          globalDecorators={globalDecorators}
          fixtureId={fixtureId}
          initialFixtureState={initialFixtureState}
          inputValues={inputValues}
          renderKey={0}
          lazy={false}
          renderMessage={msg => msg}
        />
      </RendererProvider>
    );
  });
  return {
    setServerInputs,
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

it('adds declared inputs to the fixture state', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  const { getFixtureState } = await load(YearFixture, {
    inputValues: { year: 2025 },
  });
  expect(screen.getByText('Year 2025')).toBeInTheDocument();
  expect(getFixtureState()).toMatchObject({ serverInputs: createYear(2025) });
  expect(warn).not.toHaveBeenCalled();
});

it('requests inputs changed in the Cosmos UI', async () => {
  const { setServerInputs, setFixtureState } = await load(YearFixture);
  await setFixtureState({ serverInputs: createYear(2024) });
  expect(setServerInputs).toHaveBeenLastCalledWith(createYear(2024));
});

it('ignores equal fixture state', async () => {
  const { getFixtureState, setServerInputs, setFixtureState } =
    await load(YearFixture);
  setServerInputs.mockClear();
  await setFixtureState(structuredClone(getFixtureState()!));
  expect(setServerInputs).not.toHaveBeenCalled();
});

it('adds inputs again when the fixture state is replaced', async () => {
  const { getFixtureState, setFixtureState } = await load(YearFixture);
  await act(() => setFixtureState({ viewport: {} }));
  expect(getFixtureState()).toMatchObject({
    viewport: {},
    serverInputs: createYear(2026),
  });
});

it('allows changing inputs when the fixture fails', async () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  function FailingFixture(props: { inputs: FixtureInputs }) {
    YearFixture(props);
    throw new Error('failed');
  }
  const { getFixtureState, setServerInputs, setFixtureState } =
    await load(FailingFixture);
  expect(screen.getByText('Failed')).toBeInTheDocument();
  expect(getFixtureState()).toMatchObject({ serverInputs: createYear(2026) });

  await setFixtureState({ serverInputs: createYear(2024) });
  expect(setServerInputs).toHaveBeenLastCalledWith(createYear(2024));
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

it('does not pass inputs to client fixtures', async () => {
  const ClientFixture = (props: {}) => Object.keys(props).join() || 'No props';
  const $$typeof = Symbol.for('react.client.reference');
  await load(Object.assign(ClientFixture, { $$typeof }));
  expect(screen.getByText('No props')).toBeInTheDocument();
});

it('does not pass inputs to fixtures rendered on the client', async () => {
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

it('explains why inputs are missing from the Cosmos UI', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  const { getFixtureState } = await load(YearFixture, { editable: false });
  expect(getFixtureState()).not.toHaveProperty('serverInputs');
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

describe('useServerInputs', () => {
  function Client({ change }: { change: {} }) {
    const [inputs, updateInputs] = useServerInputs();
    return (
      <button onClick={() => updateInputs(change)}>
        {JSON.stringify(inputs)}
      </button>
    );
  }

  function createFixture(change = {}) {
    return ({ inputs }: { inputs: FixtureInputs }) => {
      inputs.number('year', { defaultValue: 2026 });
      inputs.boolean('desc', { defaultValue: false });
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
      inputValues: { year: 2025 },
    });
    expect(getButton()).toHaveTextContent('{"year":2025,"desc":false}');
    await setFixtureState({ serverInputs: createYear(2024) });
    expect(getButton()).toHaveTextContent('{"year":2024,"desc":false}');
  });

  it('changes inputs', async () => {
    const { setServerInputs } = await load(createFixture({ desc: true }));
    fireEvent.click(getButton());
    expect(getButton()).toHaveTextContent('{"year":2026,"desc":true}');
    expect(setServerInputs).toHaveBeenLastCalledWith({
      ...createYear(2026),
      desc: expect.objectContaining({
        currentValue: { type: 'primitive', data: true },
      }),
    });
  });

  it('changes inputs on mount', async () => {
    function ChangeOnMount() {
      const [inputs, updateInputs] = useServerInputs();
      React.useEffect(() => updateInputs({ year: 2025 }), [updateInputs]);
      return `Year ${inputs.year}`;
    }
    await load(({ inputs }: { inputs: FixtureInputs }) => {
      inputs.number('year', { defaultValue: 2026 });
      return (
        <React.Suspense>
          <ChangeOnMount />
        </React.Suspense>
      );
    });
    expect(screen.getByText('Year 2025')).toBeInTheDocument();
  });

  it('returns new inputs on first render', async () => {
    const renders: {}[] = [];
    function FirstRender() {
      renders.push(useServerInputs()[0]);
      return null;
    }
    await load(
      ({ inputs }: { inputs: FixtureInputs }) => {
        inputs.number('year', { defaultValue: 2026 });
        return (
          <React.Suspense>
            <FirstRender />
          </React.Suspense>
        );
      },
      // The previous server render didn't declare any inputs
      { initialFixtureState: { serverInputs: {} } }
    );
    expect(renders[0]).toEqual({ year: 2026 });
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

  it('keeps default values when inputs are not editable', async () => {
    await load(createFixture({ desc: true }), { editable: false });
    fireEvent.click(getButton());
    expect(getButton()).toHaveTextContent('{"year":2026,"desc":false}');
  });

  it('returns no inputs outside of server fixtures', () => {
    render(<Client change={{}} />);
    expect(getButton()).toHaveTextContent('{}');
  });
});
