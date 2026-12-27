import net from 'node:net';
import { hasIPv6Loopback } from './ipv6.js';

// Room for a test to try the ports that follow the one it gets
const PORTS_PER_TEST = 20;

// Below the ports assigned by the OS (32768+ on Linux)
let nextPort = 20000;

// Tests of port retries need a port with free ports after it. Ports assigned
// by the OS don't work, because the next ones go to tests running in parallel.
// So each test gets its own block of ports. Holding on to the last port in the
// block keeps away other test files and other test runs (eg. from another
// worktree) until the test worker exits.
export async function findTestPort(): Promise<number> {
  const port = nextPort;
  nextPort += PORTS_PER_TEST;

  const lockPort = nextPort - 1;
  const lock = await tryListen(lockPort);
  if (!lock) return findTestPort();

  for (let p = port; p < lockPort; p++) {
    if (!(await isPortFree(p))) {
      await closeServer(lock);
      return findTestPort();
    }
  }

  // Don't keep the test worker running
  lock.unref();
  return port;
}

// On some systems (eg. macOS) listening on all addresses succeeds even when
// another server listens on the same port on localhost, so check each address
async function isPortFree(port: number) {
  const hosts = [undefined, '127.0.0.1'];
  if (await hasIPv6Loopback()) hosts.push('::1');

  for (const host of hosts) {
    const server = await tryListen(port, host);
    if (!server) return false;
    await closeServer(server);
  }
  return true;
}

function tryListen(port: number, host?: string) {
  return new Promise<null | net.Server>(resolve => {
    const server = net.createServer();
    server.once('error', () => resolve(null));
    server.listen(port, host, () => resolve(server));
  });
}

function closeServer(server: net.Server) {
  return new Promise<void>(resolve => server.close(() => resolve()));
}
