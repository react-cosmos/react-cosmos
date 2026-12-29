import { act, render, screen } from '@testing-library/react';
import React from 'react';
import type {
  DecoratorProps,
  ReactDecoratorModule,
  ReactFixture,
} from 'react-cosmos-core';
import type { FixtureParams } from '../fixtureParams/createFixtureParams.js';
import { RendererProvider } from '../rendererConnect/RendererProvider.js';
import { DecoratedFixture } from './DecoratedFixture.js';

const rendererId = 'renderer';
const fixtureId = { path: 'one.js' };

const postMessage = vi.fn();
const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

afterEach(() => {
  vi.unstubAllEnvs();
  postMessage.mockClear();
  warn.mockClear();
});

afterAll(() => warn.mockRestore());

function YearFixture({ params }: { params: FixtureParams }) {
  return `Year ${params.number('year', { defaultValue: 2026 })}`;
}

const declaredYear = {
  year: { type: 'number', defaultValue: 2026, currentValue: 2026 },
};

class ErrorDecorator extends React.Component<DecoratorProps> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? 'Failed' : this.props.children;
  }
}

const globalDecorators = [ErrorDecorator];
let userDecoratorModules: ReactDecoratorModule[] = [];
const fixtureParams = {};
const fixtureOptions = {};

async function load(fixture: ReactFixture, setFixtureParams?: () => void) {
  await act(async () => {
    render(
      <RendererProvider
        rendererId={rendererId}
        rendererConnect={{ postMessage, onMessage: () => () => {} }}
        locked={false}
        selectedFixture={null}
        selectFixture={() => {}}
        setFixtureParams={setFixtureParams}
        unselectFixture={() => {}}
        reloadRenderer={() => {}}
      >
        <DecoratedFixture
          fixtureId={fixtureId}
          fixture={fixture}
          fixtureOptions={fixtureOptions}
          fixtureParams={fixtureParams}
          userDecoratorModules={userDecoratorModules}
          globalDecorators={globalDecorators}
        />
      </RendererProvider>
    );
  });
}

function expectDeclaredParams(declaredParams: {}) {
  expect(postMessage).toHaveBeenLastCalledWith({
    type: 'declaredParamsChange',
    payload: { rendererId, fixtureId, declaredParams },
  });
}

it('posts declared params', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  await load(YearFixture as ReactFixture, () => {});
  expect(screen.getByText('Year 2026')).toBeInTheDocument();
  expectDeclaredParams(declaredYear);
  expect(warn).not.toHaveBeenCalled();
});

it('posts declared params when the fixture fails', async () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  function FailingFixture(props: { params: FixtureParams }) {
    YearFixture(props);
    throw new Error('failed');
  }
  await load(FailingFixture as ReactFixture, () => {});
  expect(screen.getByText('Failed')).toBeInTheDocument();
  expectDeclaredParams(declaredYear);
  consoleError.mockRestore();
});

it('lets user decorators catch fixture errors', async () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  class UserDecorator extends ErrorDecorator {
    render() {
      return this.state.failed ? 'Handled' : this.props.children;
    }
  }
  userDecoratorModules = [{ default: UserDecorator }];
  await load(
    () => {
      throw new Error('failed');
    },
    () => {}
  );
  expect(screen.getByText('Handled')).toBeInTheDocument();
  userDecoratorModules = [];
  consoleError.mockRestore();
});

it('posts no declared params for node fixtures', async () => {
  await load(<p>Hello</p>, () => {});
  expect(screen.getByText('Hello')).toBeInTheDocument();
  expectDeclaredParams({});
});

it('does not pass params to client fixtures', async () => {
  const ClientFixture = (props: {}) => Object.keys(props).join() || 'No props';
  const $$typeof = Symbol.for('react.client.reference');
  await load(Object.assign(ClientFixture, { $$typeof }), () => {});
  expect(screen.getByText('No props')).toBeInTheDocument();
  expectDeclaredParams({});
});

it('explains why params are missing from the Cosmos UI', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  await load(YearFixture as ReactFixture);
  expect(postMessage).not.toHaveBeenCalled();
  expect(warn).toHaveBeenCalledWith(
    expect.stringMatching(/\(year\).*readSearchParams: true/)
  );
});

it('does not warn in production', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  await load(YearFixture as ReactFixture);
  expect(warn).not.toHaveBeenCalled();
});
