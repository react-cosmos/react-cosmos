import fs from 'node:fs/promises';
import http from 'node:http';
import type net from 'node:net';
import path from 'node:path';
import express from 'express';
import type { CosmosConfigInput } from 'react-cosmos';
import { createCosmosConfig } from 'react-cosmos';
import { hasIPv6Loopback, mockConsole } from 'react-cosmos/vitest.js';
import WebSocket, { WebSocketServer } from 'ws';
import { viteConfigPlugin } from './viteConfigPlugin.js';
import { viteDevServerPlugin } from './viteDevServerPlugin.js';

const testFsDir = path.join(__dirname, '__testFs__');
const workerId = process.env.VITEST_WORKER_ID ?? '1';

let projectCount = 0;
const cleanups: (() => Promise<unknown>)[] = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

// A minimal Vite project with a fixture that can be told apart from the
// fixtures of other projects
async function createProject(
  marker: string,
  viteServerOptions = '',
  vitePlugins = ''
) {
  const rootDir = path.join(
    testFsDir,
    `devServer-${workerId}-${++projectCount}`
  );
  cleanups.push(() => fs.rm(rootDir, { recursive: true, force: true }));

  await fs.mkdir(path.join(rootDir, 'src'), { recursive: true });
  await Promise.all([
    fs.writeFile(
      path.join(rootDir, 'index.html'),
      `<!doctype html><html><head></head><body><script type="module" src="/src/main.tsx"></script></body></html>`
    ),
    fs.writeFile(
      path.join(rootDir, 'src/Marker.fixture.ts'),
      `export default '${marker}';`
    ),
    fs.writeFile(
      path.join(rootDir, 'vite.config.js'),
      `export default {
        cacheDir: './.vite',
        logLevel: 'silent',
        optimizeDeps: { noDiscovery: true },
        plugins: [${vitePlugins}],
        // Vite restarts when its config file changes, and it sometimes takes
        // the creation of this file for a change when watching files
        server: {
          watch: null,
          // Only load the renderer when a test requests it. Otherwise Vite
          // loads it in the background after serving the renderer HTML, and
          // the log that comes with it shows up at an unpredictable time.
          preTransformRequests: false,
          ${viteServerOptions}
        },
      };`
    ),
  ]);

  return rootDir;
}

// What the Cosmos dev server does with a server plugin, minus Cosmos itself
async function createCosmosServer(
  rootDir: string,
  configInput: CosmosConfigInput = {}
) {
  const app = express();
  const httpServer = http.createServer(app);
  await new Promise<void>(resolve => httpServer.listen(0, resolve));
  cleanups.push(() => {
    httpServer.closeAllConnections();
    return new Promise(resolve => httpServer.close(resolve));
  });

  const { port } = httpServer.address() as net.AddressInfo;
  const config = await viteConfigPlugin({
    config: createCosmosConfig(rootDir, { ...configInput, port }),
    mode: 'dev',
    platform: 'web',
  });

  function startPlugin() {
    return viteDevServerPlugin({
      config,
      platform: 'web',
      httpServer,
      app,
      sendMessage: () => {},
    });
  }

  return {
    app,
    httpServer,
    port,
    url: `http://localhost:${port}`,
    startPlugin,
  };
}

function viteConfigLog(rootDir: string) {
  const configPath = path.join(rootDir, 'vite.config.js');
  const relPath = path.relative(process.cwd(), configPath);
  return `[Cosmos] Using Vite config found at ${relPath}`;
}

const rendererLog = '[Cosmos] Loading Cosmos renderer at /src/main.tsx';

async function startCosmosServer(
  rootDir: string,
  configInput: CosmosConfigInput = {}
) {
  const [server] = await startCosmosServers([rootDir], configInput);
  return server;
}

// Starts all servers at the same time. They share one console mock because
// console mocks can't overlap.
async function startCosmosServers(
  rootDirs: string[],
  configInput: CosmosConfigInput = {}
) {
  return mockConsole(async ({ expectLog }) => {
    rootDirs.forEach(rootDir => expectLog(viteConfigLog(rootDir)));

    return Promise.all(
      rootDirs.map(async rootDir => {
        const server = await createCosmosServer(rootDir, configInput);
        const stopPlugin = await server.startPlugin();
        if (!stopPlugin) throw new Error('Plugin cleanup callback missing');

        let stopped = false;
        async function stop() {
          if (!stopped) {
            stopped = true;
            await stopPlugin!();
          }
        }
        cleanups.push(stop);

        return { ...server, stop };
      })
    );
  });
}

async function fetchRendererModule(url: string) {
  return mockConsole(async ({ expectLog }) => {
    expectLog(rendererLog);
    return fetchText(url);
  });
}

async function fetchText(
  url: string
): Promise<{ status: number; text: string }> {
  const res = await fetch(url);
  const text = await res.text();
  // Vite answers with 504 while it's getting its dependency cache ready, which
  // browsers respond to by reloading the page
  if (res.status === 504) return fetchText(url);
  return { status: res.status, text };
}

async function fetchViteClient(url: string) {
  const { text } = await fetchText(`${url}/@vite/client`);
  const [, token] = text.match(/const wsToken = "(.+)";/)!;
  return { text, token };
}

// Returns the first message Vite sends over its hot reloading socket
async function connectHotReloadSocket(
  port: number,
  token: string,
  origin: string
) {
  const socket = new WebSocket(
    `ws://localhost:${port}/?token=${token}`,
    'vite-hmr',
    { origin }
  );
  try {
    return await new Promise((resolve, reject) => {
      socket.once('message', msg => resolve(JSON.parse(msg.toString())));
      socket.once('error', reject);
    });
  } finally {
    socket.terminate();
  }
}

async function expectOpenInEditorGuard(baseUrl: string) {
  // Another website. Without a file, so nothing opens if the guard fails.
  const res403 = await mockConsole(async ({ expectLog }) => {
    expectLog('[Cosmos] Files can only be opened from pages served by Cosmos');
    return fetch(`${baseUrl}/__open-in-editor`, {
      headers: { 'sec-fetch-site': 'cross-site' },
    });
  });
  expect(res403.status).toBe(403);

  // Vite answers requests without a file with an error, which shows that the
  // request got through without opening anything
  const res = await fetch(`${baseUrl}/__open-in-editor`, {
    headers: { 'sec-fetch-site': 'same-origin' },
  });
  expect(res.status).toBe(500);
  expect(await res.text()).toContain('required query param "file" is missing');
}

// A server that the Vite config proxies sockets to
async function startSocketBackend() {
  const backend = new WebSocketServer({ port: 0 });
  cleanups.push(() => new Promise(resolve => backend.close(resolve)));
  backend.on('connection', socket => socket.send('backend'));
  await new Promise(resolve => backend.once('listening', resolve));
  return (backend.address() as net.AddressInfo).port;
}

function socketProxy(backendPort: number) {
  return `proxy: {
    '/socket': { target: 'ws://localhost:${backendPort}', ws: true },
  }`;
}

// Returns the first message received over a socket
async function readSocketMessage(port: number, socketPath: string) {
  const socket = new WebSocket(`ws://localhost:${port}${socketPath}`);
  try {
    return await new Promise((resolve, reject) => {
      socket.once('message', msg => resolve(msg.toString()));
      socket.once('error', reject);
    });
  } finally {
    socket.terminate();
  }
}

async function findFreePort() {
  const server = http.createServer();
  await new Promise<void>(resolve => server.listen(0, resolve));
  const { port } = server.address() as net.AddressInfo;
  await new Promise(resolve => server.close(resolve));
  return port;
}

describe('renderer served by the Cosmos server', () => {
  it('serves renderer HTML', async () => {
    const { url } = await startCosmosServer(await createProject('one'));

    const { status, text } = await fetchText(`${url}/renderer.html`);
    expect(status).toBe(200);
    expect(text).toContain('<script type="module" src="/@vite/client">');
    expect(text).toContain('<script type="module" src="/src/main.tsx">');

    const head = await fetch(`${url}/renderer.html`, { method: 'HEAD' });
    expect(head.status).toBe(200);
  });

  it('serves renderer modules', async () => {
    const { url, port } = await startCosmosServer(await createProject('one'));

    const main = await fetchRendererModule(`${url}/src/main.tsx`);
    expect(main.status).toBe(200);
    expect(main.text).toContain('mountDomRenderer');

    const imports = await fetchText(`${url}/@id/__x00__virtual:cosmos-imports`);
    expect(imports.text).toContain('src/Marker.fixture.ts');
    // The renderer connects to the port the Cosmos server is listening on
    expect(imports.text).toMatch(new RegExp(`"ws://[^"]+:${port}"`));

    const fixture = await fetchText(`${url}/src/Marker.fixture.ts`);
    expect(fixture.text).toContain('one');
  });

  it('serves renderer from the public URL', async () => {
    const rootDir = await createProject('one');
    const { url } = await startCosmosServer(rootDir, { publicUrl: '/foo/' });

    const { status, text } = await fetchText(`${url}/foo/renderer.html`);
    expect(status).toBe(200);
    expect(text).toContain('<script type="module" src="/foo/src/main.tsx">');

    const main = await fetchRendererModule(`${url}/foo/src/main.tsx`);
    expect(main.text).toContain('mountDomRenderer');
  });

  it('serves renderer from a custom path', async () => {
    const rootDir = await createProject('one');
    const { url } = await startCosmosServer(rootDir, {
      rendererUrl: '/preview/renderer',
    });

    const { status, text } = await fetchText(`${url}/preview/renderer`);
    expect(status).toBe(200);
    expect(text).toContain('<script type="module" src="/src/main.tsx">');

    expect((await fetchText(`${url}/renderer.html`)).status).toBe(404);
  });

  it('holds renderer requests until Vite is ready', async () => {
    const rootDir = await createProject('one');
    const { url, startPlugin } = await createCosmosServer(rootDir);

    await mockConsole(async ({ expectLog }) => {
      expectLog(viteConfigLog(rootDir));

      const pluginStarted = startPlugin();
      const res = await fetchText(`${url}/renderer.html`);
      cleanups.push(async () => (await pluginStarted)!());

      expect(res.status).toBe(200);
      expect(res.text).toContain('<script type="module" src="/src/main.tsx">');
    });
  });

  it('passes on requests that are not for the renderer', async () => {
    const { url, app } = await startCosmosServer(await createProject('one'));
    app.get('/_other-plugin', (_, res) => {
      res.send('Other plugin');
    });

    expect((await fetchText(`${url}/_other-plugin`)).text).toBe('Other plugin');
    // Nothing in this test serves these paths, so a 404 means Vite passed
    // them on instead of answering with the user's index.html
    expect((await fetchText(url)).status).toBe(404);
    expect((await fetchText(`${url}/index.html`)).status).toBe(404);
  });

  it('answers with the error when the renderer HTML fails', async () => {
    const rootDir = await createProject('one');
    const { url } = await startCosmosServer(rootDir);

    await fs.writeFile(
      path.join(rootDir, 'index.html'),
      `<script type="module" src="/one.js"></script><script type="module" src="/two.js"></script>`
    );

    const { status, text } = await fetchText(`${url}/renderer.html`);
    expect(status).toBe(500);
    expect(text).toContain('Multiple script paths found in index.html');
  });

  it('runs hot reloading socket on the Cosmos server', async () => {
    const { url, port } = await startCosmosServer(await createProject('one'));

    const client = await fetchViteClient(url);
    // No separate socket port for the client to connect to
    expect(client.text).toContain('const hmrPort = null;');

    const message = await connectHotReloadSocket(port, client.token, url);
    expect(message).toEqual({ type: 'connected' });
  });

  it('keeps hot reloading client port from the Vite config', async () => {
    // The port the browser reaches the Cosmos server on when a proxy or a
    // container exposes it under a different number. Nothing listens on it in
    // this test, and the socket itself stays on the Cosmos server.
    const clientPort = await findFreePort();
    const rootDir = await createProject(
      'one',
      `hmr: { clientPort: ${clientPort} }`
    );
    const { url, port } = await startCosmosServer(rootDir);

    const client = await fetchViteClient(url);
    expect(client.text).toContain(`const hmrPort = ${clientPort};`);

    const message = await connectHotReloadSocket(port, client.token, url);
    expect(message).toEqual({ type: 'connected' });
  });

  it('keeps hot reloading socket port from the Vite config', async () => {
    const socketPort = await findFreePort();
    const rootDir = await createProject('one', `hmr: { port: ${socketPort} }`);
    const { url } = await startCosmosServer(rootDir);

    const client = await fetchViteClient(url);
    expect(client.text).toContain(`const hmrPort = ${socketPort};`);

    const message = await connectHotReloadSocket(socketPort, client.token, url);
    expect(message).toEqual({ type: 'connected' });
  });

  it('proxies sockets from the Vite config through the Cosmos server', async () => {
    const backendPort = await startSocketBackend();
    const rootDir = await createProject('one', socketProxy(backendPort));
    const { port } = await startCosmosServer(rootDir);

    expect(await readSocketMessage(port, '/socket')).toBe('backend');
  });

  it('proxies sockets from the Vite config after Vite restarts', async () => {
    const backendPort = await startSocketBackend();
    const rootDir = await createProject(
      'one',
      socketProxy(backendPort),
      // Lets the test restart Vite, which Vite does by itself when its config
      // file changes
      `{
        name: 'test-restart',
        configureServer(server) {
          globalThis.restartTestVite ??= () => server.restart();
        },
      }`
    );
    const { port, httpServer } = await startCosmosServer(rootDir);
    const upgradeListeners = httpServer.listenerCount('upgrade');

    const testGlobal = globalThis as { restartTestVite?: () => Promise<void> };
    cleanups.push(async () => delete testGlobal.restartTestVite);
    await testGlobal.restartTestVite!();

    // A listener left over from before the restart would also answer proxied
    // sockets, and break them
    expect(httpServer.listenerCount('upgrade')).toBe(upgradeListeners);
    expect(await readSocketMessage(port, '/socket')).toBe('backend');
  });

  it('only opens files in the code editor for pages on the same origin', async () => {
    const { url } = await startCosmosServer(await createProject('one'));
    await expectOpenInEditorGuard(url);
  });

  it('only opens files in the code editor for pages on the same origin under the public URL', async () => {
    const rootDir = await createProject('one');
    const { url } = await startCosmosServer(rootDir, { publicUrl: '/foo/' });
    await expectOpenInEditorGuard(`${url}/foo`);
  });

  it('serves each project its own code when started at the same time', async () => {
    const rootDirs = await Promise.all([
      createProject('one'),
      createProject('two'),
    ]);
    const [server1, server2] = await startCosmosServers(rootDirs);

    const fixturePath = '/src/Marker.fixture.ts';
    expect((await fetchText(server1.url + fixturePath)).text).toContain('one');
    expect((await fetchText(server2.url + fixturePath)).text).toContain('two');
  });

  it('detaches from the Cosmos server on cleanup', async () => {
    const { httpServer, stop } = await startCosmosServer(
      await createProject('one')
    );
    expect(httpServer.listenerCount('upgrade')).toBe(1);

    await stop();
    expect(httpServer.listenerCount('upgrade')).toBe(0);
  });
});

describe('renderer served by its own server', () => {
  it('serves renderer on the Vite port', async () => {
    const port = await findFreePort();
    const { url } = await startCosmosServer(await createProject('one'), {
      vite: { port },
    });

    const { status, text } = await fetchText(`http://localhost:${port}`);
    expect(status).toBe(200);
    expect(text).toContain('<script type="module" src="/src/main.tsx">');

    expect((await fetchText(`${url}/renderer.html`)).status).toBe(404);
  });

  it('only opens files in the code editor for pages on the same origin', async () => {
    const port = await findFreePort();
    await startCosmosServer(await createProject('one'), { vite: { port } });
    await expectOpenInEditorGuard(`http://localhost:${port}`);
  });

  it('fails when the Vite port is taken', async () => {
    const port = await findFreePort();
    await startCosmosServer(await createProject('one'), { vite: { port } });

    const rootDir2 = await createProject('two');
    const server2 = await createCosmosServer(rootDir2, { vite: { port } });
    await mockConsole(async ({ expectLog }) => {
      expectLog(viteConfigLog(rootDir2));
      await expect(server2.startPlugin()).rejects.toThrow(
        `Port ${port} is already in use`
      );
    });

    // The first renderer is still the one answering
    const fixture = await fetchText(
      `http://localhost:${port}/src/Marker.fixture.ts`
    );
    expect(fixture.text).toContain('one');
  });

  // Vite listens on 127.0.0.1, so it can bind a port that's taken on ::1
  it('fails when the Vite port is taken on another localhost address', async ctx => {
    if (!(await hasIPv6Loopback())) return ctx.skip();

    const port = await findFreePort();
    const otherServer = http.createServer();
    await new Promise<void>(resolve =>
      otherServer.listen(port, '::1', resolve)
    );
    cleanups.push(
      () => new Promise(resolve => otherServer.close(() => resolve(undefined)))
    );

    const rootDir = await createProject('one');
    const server = await createCosmosServer(rootDir, { vite: { port } });
    await mockConsole(async ({ expectLog }) => {
      expectLog(viteConfigLog(rootDir));
      await expect(server.startPlugin()).rejects.toThrow(
        `Port ${port} is already in use`
      );
    });
  });

  it('frees the Vite port on cleanup', async () => {
    const port = await findFreePort();
    const { stop } = await startCosmosServer(await createProject('one'), {
      vite: { port },
    });

    await stop();
    await expect(fetch(`http://localhost:${port}`)).rejects.toThrow();
  });
});

it('does nothing on native platform', async () => {
  const rootDir = await createProject('one');
  const cleanup = await viteDevServerPlugin({
    config: createCosmosConfig(rootDir),
    platform: 'native',
    httpServer: http.createServer(),
    app: express(),
    sendMessage: () => {},
  });
  expect(cleanup).toBeUndefined();
});
