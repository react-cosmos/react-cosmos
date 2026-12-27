import 'isomorphic-fetch';
import fs from 'node:fs/promises';
import path from 'node:path';
import { mockConsole } from '../../testHelpers/mockConsole.js';
import { mockCosmosPlugins } from '../../testHelpers/mockCosmosPlugins.js';
import { mockCosmosConfig } from '../../testHelpers/mockFs.js';
import { mockCliArgs } from '../../testHelpers/mockYargs.js';
import { createTestPortFinder } from '../../testHelpers/testPorts.js';
import { viteWorkerId } from '../../testHelpers/viteUtils.js';
import { startDevServer } from '../startDevServer.js';

const findTestPort = createTestPortFinder(22400);

let port: number;

const testFsPath = path.join(__dirname, '../__testFs__');
const pluginPath = path.join(testFsPath, `plugin-${viteWorkerId()}`);

// Package managers like pnpm resolve modules inside a dot directory
const dotPluginPath = path.join(
  testFsPath,
  '.pnpm',
  `plugin-${viteWorkerId()}`
);

const testCosmosPlugin = {
  name: 'Test Cosmos plugin',
  rootDir: pluginPath,
  ui: path.join(pluginPath, 'ui.js'),
};

const testCosmosDotPlugin = {
  name: 'Test Cosmos dot plugin',
  rootDir: dotPluginPath,
  ui: path.join(dotPluginPath, 'ui.js'),
};

// A JS file outside any plugin, like a config with secrets
const nonPluginJsPath = path.join(testFsPath, `secret-${viteWorkerId()}.js`);

let _stopServer: (() => Promise<unknown>) | undefined;

beforeAll(async () => {
  await mockCliArgs({});
  port = await findTestPort();
  await mockCosmosConfig('cosmos.config.json', {
    rootDir: testFsPath,
    port,
  });
  await mockCosmosPlugins([testCosmosPlugin, testCosmosDotPlugin]);

  for (const plugin of [testCosmosPlugin, testCosmosDotPlugin]) {
    await fs.mkdir(plugin.rootDir, { recursive: true });
    await fs.writeFile(plugin.ui, 'export {}', 'utf8');
  }
  await fs.writeFile(nonPluginJsPath, 'export const secret = 1', 'utf8');

  await mockConsole(async ({ expectLog }) => {
    expectLog('[Cosmos] Using config found at cosmos.config.json');
    expectLog(
      '[Cosmos] Found 2 plugins: Test Cosmos plugin, Test Cosmos dot plugin'
    );
    expectLog(
      `[Cosmos] See you at http://localhost:${port} (use --host to open Cosmos from other devices)`
    );

    _stopServer = await startDevServer('web');
  });
});

afterAll(async () => {
  await _stopServer!();
  await fs.rm(pluginPath, { recursive: true, force: true });
  await fs.rm(dotPluginPath, { recursive: true, force: true });
  await fs.rm(nonPluginJsPath, { force: true });
});

it('embeds plugin in playground HTML', async () => {
  const res = await fetch(`http://localhost:${port}`);
  expect(res.status).toBe(200);

  const html = await res.text();
  expect(html).toContain(
    JSON.stringify([testCosmosPlugin, testCosmosDotPlugin])
  );
});

it('serves plugin JS files', async () => {
  const res = await fetch(
    `http://localhost:${port}/_plugin${pluginUrlPath(testCosmosPlugin.ui)}`
  );
  expect(res.status).toBe(200);

  const uiJs = await res.text();
  expect(uiJs).toBe('export {}');
});

it('serves plugin JS files from dot directories', async () => {
  const res = await fetch(
    `http://localhost:${port}/_plugin${pluginUrlPath(testCosmosDotPlugin.ui)}`
  );
  expect(res.status).toBe(200);

  const uiJs = await res.text();
  expect(uiJs).toBe('export {}');
});

it('does not serve JS files that are not plugin scripts', async () => {
  const res = await fetch(
    `http://localhost:${port}/_plugin${pluginUrlPath(nonPluginJsPath)}`
  );
  expect(res.status).toBe(404);
});

it('does not serve JS files reached by traversing out of a plugin dir', async () => {
  // Encoded so that fetch doesn't normalize the dot segments away
  const traversalPath = `${pluginUrlPath(pluginPath)}/%2E%2E/${path.basename(
    nonPluginJsPath
  )}`;
  const res = await fetch(`http://localhost:${port}/_plugin${traversalPath}`);
  expect(res.status).toBe(404);
});

function pluginUrlPath(uiPath: string) {
  // Windows paths don't start with a slash (e.g. C:\foo\bar.js)
  return uiPath.startsWith('/') ? uiPath : `/${uiPath}`;
}
