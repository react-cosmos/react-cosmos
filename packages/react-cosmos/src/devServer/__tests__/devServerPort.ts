import http from 'node:http';
import 'isomorphic-fetch';
import path from 'node:path';
import { vi } from 'vitest';
import type {
  CosmosConfigPluginArgs,
  DevServerPluginArgs,
} from '../../cosmosPlugin/types.js';
import { getWebSocketUrl } from '../../shared/webSocketUrl.js';
import { mockConsole } from '../../testHelpers/mockConsole.js';
import { createTestPortFinder } from '../../testHelpers/testPorts.js';
import { startDevServer } from '../startDevServer.js';

const { mockCosmosPlugins } = await vi.hoisted(
  () => import('../../testHelpers/mockCosmosPlugins.js')
);
const { mockCosmosConfig, mockFile } = await vi.hoisted(
  () => import('../../testHelpers/mockFs.js')
);
await vi.hoisted(() => import('../../testHelpers/mockOsNetworkInterfaces.js'));
const { mockCliArgs } = await vi.hoisted(
  () => import('../../testHelpers/mockYargs.js')
);

const findTestPort = createTestPortFinder(21000);

const testCosmosPlugin = {
  name: 'Test Cosmos plugin',
  rootDir: path.join(__dirname, 'mock-cosmos-plugin'),
  server: path.join(__dirname, 'mock-cosmos-plugin/server.js'),
};

const testServerPlugin = {
  name: 'testServerPlugin',
  config: vi.fn(({ config }: CosmosConfigPluginArgs) => config),
  devServer: vi.fn((_: DevServerPluginArgs) => {}),
};

let otherServer: http.Server;
let takenPort: number;

beforeEach(async () => {
  // Another server takes the port before Cosmos starts
  otherServer = http.createServer((_, res) => res.end('Not Cosmos'));
  takenPort = await findTestPort();
  await new Promise<void>(resolve => otherServer.listen(takenPort, resolve));

  testServerPlugin.config.mockClear();
  testServerPlugin.devServer.mockClear();

  await mockCliArgs({});
  await mockFile(testCosmosPlugin.server, { default: testServerPlugin });
  await mockCosmosPlugins([testCosmosPlugin]);
});

afterEach(async () => {
  await new Promise(resolve => otherServer.close(resolve));
});

it('moves to another port and shares it with plugins', async () => {
  await mockCosmosConfig('cosmos.config.json', {
    rootDir: __dirname,
    port: takenPort,
  });

  const newPort = takenPort + 1;
  const stopServer = await mockConsole(async ({ expectLog }) => {
    expectLog('[Cosmos] Using config found at cosmos.config.json');
    expectLog('[Cosmos] Found 1 plugin: Test Cosmos plugin');
    expectLog(`[Cosmos] Port ${takenPort} already in use, trying next...`);
    expectLog(
      `[Cosmos] See you at http://localhost:${newPort} or http://192.168.1.10:${newPort}`
    );
    return startDevServer('web');
  });
  try {
    // Config plugins run before the port is bound
    const [configArgs] = testServerPlugin.config.mock.calls[0];
    expect(configArgs.config.port).toBe(takenPort);

    const [{ config }] = testServerPlugin.devServer.mock.calls[0];
    expect(config.port).toBe(newPort);
    expect(getWebSocketUrl(config)).toBe(`ws://192.168.1.10:${config.port}`);

    const res = await fetch(`http://localhost:${config.port}`);
    expect(await res.text()).toContain('<title>React Cosmos</title>');
  } finally {
    await stopServer();
  }
});

it('fails when the port is taken and port retries are off', async () => {
  await mockCosmosConfig('cosmos.config.json', {
    rootDir: __dirname,
    port: takenPort,
    portRetries: 0,
  });

  await mockConsole(async ({ expectLog }) => {
    expectLog('[Cosmos] Using config found at cosmos.config.json');
    expectLog('[Cosmos] Found 1 plugin: Test Cosmos plugin');
    await expect(startDevServer('web')).rejects.toThrow(
      `Port ${takenPort} is already in use`
    );
  });
  expect(testServerPlugin.devServer).not.toBeCalled();

  // The other server is left alone
  const res = await fetch(`http://localhost:${takenPort}`);
  expect(await res.text()).toBe('Not Cosmos');
});
