import React from 'react';
import type { UserModuleWrappers } from 'react-cosmos-core';
import { encodeRendererUrlFixture } from 'react-cosmos-core';
import type { FixtureParams } from 'react-cosmos-renderer';
import { renderToReadableStream } from 'react-dom/server.edge';
import { nextCosmosPage } from './nextCosmosPage.js';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

async function YearFixture({ params }: { params: FixtureParams }) {
  await Promise.resolve();
  const year = params.number('year', { defaultValue: 2026, min: 2021 });
  return <p>{`Year ${year}`}</p>;
}

const moduleWrappers: UserModuleWrappers = {
  lazy: false,
  fixtures: { 'year.js': { module: { default: YearFixture } } },
  decorators: {},
};

async function renderPage(
  readSearchParams: boolean | undefined,
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>,
  overrides: Partial<UserModuleWrappers> = {}
) {
  const Page = nextCosmosPage({
    rendererConfig: { rendererUrl: null, webSocketUrl: null },
    moduleWrappers: { ...moduleWrappers, ...overrides } as UserModuleWrappers,
    readSearchParams,
  });
  const fixture = encodeURIComponent(
    encodeRendererUrlFixture({ path: 'year.js' })
  );
  const stream = await renderToReadableStream(
    await Page({ params: Promise.resolve({ fixture }), searchParams })
  );
  await stream.allReady;
  return new Response(stream).text();
}

const query = (fixtureParams: string | string[]) =>
  Promise.resolve({ fixtureParams });

it('renders the fixture with param values from the query string', async () => {
  expect(await renderPage(true, query('{"year":2023}'))).toContain('Year 2023');
});

it.each([
  ['missing', Promise.resolve({})],
  ['malformed', query('{"year":')],
  ['repeated', query(['{"year":2023}', '{"year":2024}'])],
  ['invalid', query('{"year":1900}')],
])('renders default values when params are %s', async (_, searchParams) => {
  expect(await renderPage(true, searchParams)).toContain('Year 2026');
});

it('finishes rendering when a decorator hides the fixture', async () => {
  const decorators = {
    'cosmos.decorator.js': { module: { default: () => <p>No fixture</p> } },
  };
  const html = await renderPage(true, query('{}'), { decorators });
  expect(html).toContain('No fixture');
});

it('supports fixtures that suspend', async () => {
  const data = Promise.resolve('data');
  function SuspendingFixture({ params }: { params: FixtureParams }) {
    const year = params.number('year', { defaultValue: 2026 });
    return <p>{`Year ${year} ${React.use(data)}`}</p>;
  }
  const fixtures = { 'year.js': { module: { default: SuspendingFixture } } };
  const html = await renderPage(true, query('{"year":2023}'), { fixtures });
  expect(html).toContain('Year 2023 data');
});

it('does not access searchParams unless opted in', async () => {
  // Accessing them makes Next.js render the route dynamically
  const then = vi.fn();
  const searchParams = { then } as unknown as Promise<{}>;
  expect(await renderPage(undefined, searchParams)).toContain('Year 2026');
  expect(then).not.toHaveBeenCalled();
});

describe('read-only params warning', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  afterEach(() => {
    vi.unstubAllEnvs();
    warn.mockClear();
  });

  afterAll(() => warn.mockRestore());

  it('explains how to make params editable in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    await renderPage(undefined, Promise.resolve({}));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/\(year\).*year\.js.*readSearchParams: true/)
    );
  });

  it('is not shown when params are editable', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    await renderPage(true, Promise.resolve({}));
    expect(warn).not.toHaveBeenCalled();
  });

  it('is not shown in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await renderPage(undefined, Promise.resolve({}));
    expect(warn).not.toHaveBeenCalled();
  });
});
