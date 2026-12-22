// WARNING: Module mocks need to be imported before the mocked modules are
// imported, which are sometimes imported indirectly by the modules being
// tested. Otherwise the mocks will be applied too late and the tests will run
// against the unmocked original modules instead.
import { mockCosmosPlugins } from '../../testHelpers/mockCosmosPlugins.js';
import { mockCosmosConfig } from '../../testHelpers/mockFs.js';
import '../../testHelpers/mockOsNetworkInterfaces.js';
import { mockCliArgs } from '../../testHelpers/mockYargs.js';

import fs from 'node:fs/promises';
import path from 'node:path';
import launchEditor from '@skidding/launch-editor';
import { vi } from 'vitest';
import { mockConsole } from '../../testHelpers/mockConsole.js';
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

function openFile(query: string) {
  return fetch(`http://localhost:${port}/_open?${query}`);
}

it('opens file in editor', async () => {
  const res = await openFile(
    `filePath=${encodeURIComponent(filePath)}&line=3&column=5`
  );

  expect(res.status).toBe(200);
  expect(launchEditor).toHaveBeenCalledWith(
    `${filePath}:3:5`,
    expect.any(Function)
  );
});

it('responds with error when no editor is found', async () => {
  vi.mocked(launchEditor).mockImplementation((file, onError) => {
    onError?.(file, 'No editor found');
  });

  const res = await mockConsole(async ({ expectLog }) => {
    expectLog(
      '[Cosmos] Failed to open file in code editor. Is it running? Otherwise set LAUNCH_EDITOR to its command (e.g. code) when starting Cosmos.'
    );
    return openFile(`filePath=${encodeURIComponent(filePath)}`);
  });

  expect(res.status).toBe(500);
  expect(await res.text()).toMatch(/set LAUNCH_EDITOR/);
});
