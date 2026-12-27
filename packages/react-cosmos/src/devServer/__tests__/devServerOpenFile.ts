import fs from 'node:fs/promises';
import path from 'node:path';
import launchEditor from '@skidding/launch-editor';
import { vi } from 'vitest';
import { mockConsole } from '../../testHelpers/mockConsole.js';
import { mockCosmosPlugins } from '../../testHelpers/mockCosmosPlugins.js';
import { mockCosmosConfig } from '../../testHelpers/mockFs.js';
import { mockCliArgs } from '../../testHelpers/mockYargs.js';
import { createTestPortFinder } from '../../testHelpers/testPorts.js';
import { viteWorkerId } from '../../testHelpers/viteUtils.js';
import { startDevServer } from '../startDevServer.js';

vi.mock('@skidding/launch-editor', () => ({ default: vi.fn() }));

const findTestPort = createTestPortFinder(22000);

let port: number;

const testFsPath = path.join(__dirname, '../__testFs__');
const filePath = path.join(testFsPath, `openFile-${viteWorkerId()}.js`);

let _stopServer: (() => Promise<unknown>) | undefined;

beforeAll(async () => {
  await mockCliArgs({});
  port = await findTestPort();
  await mockCosmosConfig('cosmos.config.json', {
    rootDir: testFsPath,
    port,
  });
  await mockCosmosPlugins([]);

  await fs.mkdir(testFsPath, { recursive: true });
  await fs.writeFile(filePath, 'export {}', 'utf8');

  await mockConsole(async ({ expectLog }) => {
    expectLog('[Cosmos] Using config found at cosmos.config.json');
    expectLog(
      `[Cosmos] See you at http://localhost:${port} (use --host to open Cosmos from other devices)`
    );

    _stopServer = await startDevServer('web');
  });
});

afterAll(async () => {
  await _stopServer!();
  await fs.rm(filePath, { force: true });
});

beforeEach(() => {
  vi.mocked(launchEditor).mockReset();
});

function openFile(body: object, headers?: Record<string, string>) {
  return fetch(`http://localhost:${port}/_open`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

it('opens file in editor', async () => {
  const res = await openFile({ filePath, line: 3, column: 5 });

  expect(res.status).toBe(200);
  expect(launchEditor).toHaveBeenCalledWith(
    `${filePath}:3:5`,
    expect.any(Function)
  );
});

it('ignores GET requests', async () => {
  const res = await fetch(
    `http://localhost:${port}/_open?filePath=${filePath}`
  );

  expect(res.status).toBe(404);
  expect(launchEditor).not.toHaveBeenCalled();
});

it('rejects requests that are not JSON', async () => {
  const res = await fetch(`http://localhost:${port}/_open`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ filePath }),
  });

  expect(res.status).toBe(400);
  expect(launchEditor).not.toHaveBeenCalled();
});

it('rejects requests without file path', async () => {
  const res = await openFile({ line: 3 });

  expect(res.status).toBe(400);
  expect(launchEditor).not.toHaveBeenCalled();
});

it('rejects requests from other websites', async () => {
  const res = await mockConsole(async ({ expectLog }) => {
    expectLog('[Cosmos] Files can only be opened from pages served by Cosmos');
    return openFile({ filePath }, { Origin: 'http://evil.example' });
  });

  expect(res.status).toBe(403);
  expect(launchEditor).not.toHaveBeenCalled();
});

it('responds with error when no editor is found', async () => {
  vi.mocked(launchEditor).mockImplementation((file, onError) => {
    onError?.(file, 'No editor found');
  });

  const res = await mockConsole(async ({ expectLog }) => {
    expectLog(
      '[Cosmos] Failed to open file in code editor. Is it running? Otherwise set LAUNCH_EDITOR to its command (e.g. code) when starting Cosmos.'
    );
    return openFile({ filePath });
  });

  expect(res.status).toBe(500);
  expect(await res.text()).toMatch(/set LAUNCH_EDITOR/);
});
