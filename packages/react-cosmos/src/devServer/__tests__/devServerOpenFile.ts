import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import launchEditor from '@skidding/launch-editor';
import { vi } from 'vitest';
import { mockConsole } from '../../testHelpers/mockConsole.js';
import { mockCosmosPlugins } from '../../testHelpers/mockCosmosPlugins.js';
import { mockCosmosConfig } from '../../testHelpers/mockFs.js';
import { mockOsNetworkInterfaces } from '../../testHelpers/mockOsNetworkInterfaces.js';
import { mockCliArgs } from '../../testHelpers/mockYargs.js';
import { viteWorkerId } from '../../testHelpers/viteUtils.js';
import { startDevServer } from '../startDevServer.js';

vi.mock('@skidding/launch-editor', () => ({ default: vi.fn() }));

const port = 5000 + viteWorkerId();

const testFsPath = path.join(__dirname, '../__testFs__');
const filePath = path.join(testFsPath, `openFile-${viteWorkerId()}.js`);

let _stopServer: (() => Promise<unknown>) | undefined;

beforeAll(async () => {
  mockOsNetworkInterfaces();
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
      `[Cosmos] See you at http://localhost:${port} or http://192.168.1.10:${port}`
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

const jsonHeaders = { 'Content-Type': 'application/json' };

it('opens file in editor', async () => {
  const res = await request({
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ filePath, line: 3, column: 5 }),
  });

  expect(res.status).toBe(200);
  expect(launchEditor).toHaveBeenCalledWith(
    `${filePath}:3:5`,
    expect.any(Function)
  );
});

it('opens file relative to rootDir in editor', async () => {
  const res = await request({
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ filePath: path.basename(filePath) }),
  });

  expect(res.status).toBe(200);
  expect(launchEditor).toHaveBeenCalledWith(
    `${filePath}:1:1`,
    expect.any(Function)
  );
});

it('ignores GET requests', async () => {
  // A GET request can be sent from any website, e.g. via <img src>
  const res = await request({
    method: 'GET',
    urlPath: `/_open?filePath=${encodeURIComponent(filePath)}`,
  });

  expect(res.status).toBe(404);
  expect(launchEditor).not.toHaveBeenCalled();
});

it('rejects requests that are not JSON', async () => {
  // HTML forms on any website can send form-encoded and text/plain POSTs
  const res = await request({
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ filePath }),
  });

  expect(res.status).toBe(400);
  expect(launchEditor).not.toHaveBeenCalled();
});

it('rejects requests for a foreign host', async () => {
  // A website that rebinds its domain to 127.0.0.1 sends its own Host header
  const res = await request({
    method: 'POST',
    headers: { ...jsonHeaders, Host: `evil.example:${port}` },
    body: JSON.stringify({ filePath }),
  });

  expect(res.status).toBe(403);
  expect(launchEditor).not.toHaveBeenCalled();
});

it('rejects requests from a foreign host before reading them', async () => {
  // Other devices only get a 403, and not the error for the malformed body
  const res = await request({
    method: 'POST',
    headers: { ...jsonHeaders, Host: `evil.example:${port}` },
    body: '{',
  });

  expect(res.status).toBe(403);
});

it('rejects requests from a foreign origin', async () => {
  const res = await request({
    method: 'POST',
    headers: { ...jsonHeaders, Origin: 'http://evil.example' },
    body: JSON.stringify({ filePath }),
  });

  expect(res.status).toBe(403);
  expect(launchEditor).not.toHaveBeenCalled();
});

it('accepts requests from its own origin', async () => {
  const res = await request({
    method: 'POST',
    headers: { ...jsonHeaders, Origin: `http://127.0.0.1:${port}` },
    body: JSON.stringify({ filePath }),
  });

  expect(res.status).toBe(200);
  expect(launchEditor).toHaveBeenCalled();
});

it('rejects requests from other sites', async () => {
  // Browsers say where requests come from when they send them to localhost
  const res = await request({
    method: 'POST',
    headers: { ...jsonHeaders, 'Sec-Fetch-Site': 'same-site' },
    body: JSON.stringify({ filePath }),
  });

  expect(res.status).toBe(403);
  expect(launchEditor).not.toHaveBeenCalled();
});

it.each([
  ['absolute', path.join(path.parse(testFsPath).root, 'outside.js')],
  ['relative', '../'.repeat(30) + 'outside.js'],
])('rejects %s path outside the project', async (type, outsidePath) => {
  const res = await request({
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ filePath: outsidePath }),
  });

  expect(res.status).toBe(403);
  expect(launchEditor).not.toHaveBeenCalled();
});

it('rejects requests without file path', async () => {
  const res = await request({
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ line: 3 }),
  });

  expect(res.status).toBe(400);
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
    return request({
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ filePath }),
    });
  });

  expect(res.status).toBe(500);
  expect(res.body).toMatch(/set LAUNCH_EDITOR/);
});

type RequestArgs = {
  method: string;
  urlPath?: string;
  headers?: Record<string, string>;
  body?: string;
};

// Unlike fetch, http.request can set the Host header
function request({ method, urlPath = '/_open', headers, body }: RequestArgs) {
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port, method, path: urlPath, headers },
      res => {
        let resBody = '';
        res.setEncoding('utf8');
        res.on('data', chunk => (resBody += chunk));
        res.on('end', () =>
          resolve({ status: res.statusCode!, body: resBody })
        );
      }
    );
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}
