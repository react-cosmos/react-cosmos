import http from 'node:http';
import net from 'node:net';
import { vi } from 'vitest';
import { hasIPv6Loopback } from '../testHelpers/ipv6.js';
import { mockConsole } from '../testHelpers/mockConsole.js';
import { createTestPortFinder } from '../testHelpers/testPorts.js';
import { listenOnAvailablePort } from './listenOnAvailablePort.js';
import { isUnsafePort } from './unsafePorts.js';

// Lets tests block ports from their own range, because the ones that browsers
// block could be taken by another process
const blockedTestPorts = vi.hoisted(() => new Set<number>());
vi.mock('./unsafePorts.js', async importOriginal => {
  const original = await importOriginal<typeof import('./unsafePorts.js')>();
  return {
    isUnsafePort: (port: number) =>
      blockedTestPorts.has(port) || original.isUnsafePort(port),
  };
});

const findTestPort = createTestPortFinder(20000);

const servers: net.Server[] = [];

afterEach(async () => {
  blockedTestPorts.clear();
  await Promise.all(servers.splice(0).map(closeServer));
});

function createServer() {
  const server = http.createServer();
  servers.push(server);
  return server;
}

function closeServer(server: net.Server) {
  return new Promise<void>(resolve => {
    if (server.listening) server.close(() => resolve());
    else resolve();
  });
}

// Take a port the way another process would
async function occupyPort(port: number, host?: string) {
  const server = createServer();
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  return (server.address() as net.AddressInfo).port;
}

// Take a port that has free ports after it
async function occupyTestPort(host?: string) {
  return occupyPort(await findTestPort(), host);
}

function boundPort(server: net.Server) {
  return (server.address() as net.AddressInfo).port;
}

it('listens on the requested port', async () => {
  const port = await findTestPort();
  const server = createServer();

  const args = { port, portRetries: 10, host: null };
  expect(await listenOnAvailablePort(server, args)).toBe(port);
  expect(boundPort(server)).toBe(port);
  // Null host listens on localhost only
  expect((server.address() as net.AddressInfo).address).toBe('127.0.0.1');
});

it('listens on IPv4 and IPv6 addresses for 0.0.0.0', async () => {
  const server = createServer();

  const args = { port: await findTestPort(), portRetries: 10, host: '0.0.0.0' };
  await listenOnAvailablePort(server, args);
  const { address } = server.address() as net.AddressInfo;
  expect(address).toBe((await hasIPv6Loopback()) ? '::' : '0.0.0.0');
});

it('moves to another port when the requested one is taken', async () => {
  const port = await occupyTestPort();
  const server = createServer();

  await mockConsole(async ({ expectLog }) => {
    expectLog(`[Cosmos] Port ${port} already in use, trying next...`);

    const args = { port, portRetries: 10, host: null };
    const newPort = await listenOnAvailablePort(server, args);
    expect(newPort).toBeGreaterThan(port);
    expect(newPort).toBeLessThanOrEqual(port + 10);
    expect(boundPort(server)).toBe(newPort);
  });
});

// A server that only listens on localhost doesn't always prevent another one
// from binding the same port on all addresses (eg. on macOS)
it.each(['127.0.0.1', '::1'])(
  'moves to another port when the requested one is taken on %s',
  async localhost => {
    let port: number;
    try {
      port = await occupyTestPort(localhost);
    } catch {
      // No IPv6 on this machine
      return;
    }
    const server = createServer();

    await mockConsole(async ({ expectLog }) => {
      expectLog(`[Cosmos] Port ${port} already in use, trying next...`);

      const args = { port, portRetries: 10, host: null };
      expect(await listenOnAvailablePort(server, args)).toBeGreaterThan(port);
    });
  }
);

it('moves to another port when the host port is taken on all addresses', async () => {
  const port = await occupyTestPort('0.0.0.0');
  const server = createServer();

  await mockConsole(async ({ expectLog }) => {
    expectLog(`[Cosmos] Port ${port} already in use, trying next...`);

    const args = { port, portRetries: 10, host: '127.0.0.1' };
    expect(await listenOnAvailablePort(server, args)).toBeGreaterThan(port);
  });
});

it('gives each server its own port when they start at the same time', async () => {
  const port = await findTestPort();
  const args = { port, portRetries: 10, host: null };

  await mockConsole(async ({ expectLog }) => {
    // Two servers lose the first port, and one of them also loses the second
    expectLog(`[Cosmos] Port ${port} already in use, trying next...`);
    expectLog(`[Cosmos] Port ${port + 1} already in use, trying next...`);

    const ports = await Promise.all([
      listenOnAvailablePort(createServer(), args),
      listenOnAvailablePort(createServer(), args),
      listenOnAvailablePort(createServer(), args),
    ]);
    expect(new Set(ports).size).toBe(3);
    expect(ports).toContain(port);
  });
});

it('fails when the requested port is taken and retries are off', async () => {
  const port = await occupyTestPort();
  const server = createServer();

  const args = { port, portRetries: 0, host: null };
  await expect(listenOnAvailablePort(server, args)).rejects.toThrow(
    `Port ${port} is already in use`
  );
  expect(server.listening).toBe(false);
});

it('fails when no port is available within the retry limit', async () => {
  const port = await occupyTestPort();
  const nextPort = port + 1;
  await occupyPort(nextPort);
  const server = createServer();

  await mockConsole(async ({ expectLog }) => {
    expectLog(`[Cosmos] Port ${port} already in use, trying next...`);

    const args = { port, portRetries: 1, host: null };
    await expect(listenOnAvailablePort(server, args)).rejects.toThrow(
      `No available port found between ${port} and ${nextPort}`
    );
  });
});

it('skips ports blocked by browsers', async () => {
  const port = await occupyTestPort();
  blockedTestPorts.add(port + 1).add(port + 2);
  const server = createServer();

  await mockConsole(async ({ expectLog }) => {
    expectLog(`[Cosmos] Port ${port} already in use, trying next...`);

    const args = { port, portRetries: 10, host: null };
    expect(await listenOnAvailablePort(server, args)).toBe(port + 3);
  });
});

it('knows which ports are blocked by browsers', () => {
  expect(isUnsafePort(5059)).toBe(false);
  expect(isUnsafePort(5060)).toBe(true);
  expect(isUnsafePort(10080)).toBe(true);
});

it('warns about a requested port blocked by browsers', async () => {
  const port = await findTestPort();
  blockedTestPorts.add(port);
  const server = createServer();

  await mockConsole(async ({ expectLog }) => {
    expectLog(
      `[Cosmos] Warning: Browsers block port ${port}, choose another one if the Cosmos UI doesn't load`
    );

    const args = { port, portRetries: 10, host: null };
    expect(await listenOnAvailablePort(server, args)).toBe(port);
  });
});

it('lets the OS pick a port when the requested port is 0', async () => {
  const server = createServer();

  const args = { port: 0, portRetries: 0, host: null };
  const port = await listenOnAvailablePort(server, args);
  expect(port).toBeGreaterThan(0);
  expect(boundPort(server)).toBe(port);
});
