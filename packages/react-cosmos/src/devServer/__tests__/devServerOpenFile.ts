import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import launchEditor from '@skidding/launch-editor';
import { vi } from 'vitest';
import { mockConsole } from '../../testHelpers/mockConsole.js';
import { mockCosmosPlugins } from '../../testHelpers/mockCosmosPlugins.js';
import { mockCosmosConfig } from '../../testHelpers/mockFs.js';
import { mockCliArgs } from '../../testHelpers/mockYargs.js';
import { viteWorkerId } from '../../testHelpers/viteUtils.js';
import { startDevServer } from '../startDevServer.js';

vi.mock('@skidding/launch-editor', () => ({ default: vi.fn() }));

const port = 5000 + viteWorkerId();

const testFsPath = path.join(__dirname, '../__testFs__');
const filePath = path.join(testFsPath, `openFile-${viteWorkerId()}.js`);

let _stopServer: (() => Promise<unknown>) | undefined;

beforeAll(async () => {
  await mockCliArgs({});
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
    expectLog(
      '[Cosmos] Files can only be opened from pages served by Cosmos on this machine'
    );
    return openFile({ filePath }, { Origin: 'http://evil.example' });
  });

  expect(res.status).toBe(403);
  expect(launchEditor).not.toHaveBeenCalled();
});

it('rejects requests for a foreign host', async () => {
  // A website that rebinds its domain to 127.0.0.1 sends its own Host header
  const res = await mockConsole(async ({ expectLog }) => {
    expectLog(
      '[Cosmos] Files can only be opened from pages served by Cosmos on this machine'
    );
    return openFileForHost(`evil.example:${port}`);
  });

  expect(res).toBe(403);
  expect(launchEditor).not.toHaveBeenCalled();
});

it.each([
  ['absolute', path.join(path.parse(testFsPath).root, 'outside.js')],
  ['relative', '../'.repeat(30) + 'outside.js'],
])('rejects %s path outside the project', async (type, outsidePath) => {
  const res = await openFile({ filePath: outsidePath });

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

// Unlike fetch, http.request can set the Host header
function openFileForHost(host: string) {
  return new Promise<number>((resolve, reject) => {
    const headers = { 'Content-Type': 'application/json', Host: host };
    const req = http.request(
      { host: '127.0.0.1', port, method: 'POST', path: '/_open', headers },
      res => {
        res.resume();
        resolve(res.statusCode!);
      }
    );
    req.on('error', reject);
    req.end(JSON.stringify({ filePath }));
  });
}
