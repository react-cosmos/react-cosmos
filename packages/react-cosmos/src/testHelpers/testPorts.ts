import net from 'node:net';

// Room for a test to try the ports that follow the one it gets
const PORTS_PER_TEST = 20;

// Tests of port retries need a port with free ports after it. Ports assigned
// by the OS don't work, because the next ones go to tests running in parallel.
// So each test gets its own block of ports, below the OS ones (32768+ on
// Linux). Test files start from different ports, but test runs in other
// processes (eg. from another worktree) go for the same blocks. To keep them
// away we hold on to the last port in the block until the test worker exits.
export function createTestPortFinder(firstPort: number) {
  let nextPort = firstPort;

  return async function findTestPort(): Promise<number> {
    const port = nextPort;
    const lockPort = port + PORTS_PER_TEST - 1;
    nextPort += PORTS_PER_TEST;

    const lock = await tryListen(lockPort);
    if (!lock) return findTestPort();

    for (let p = port; p < lockPort; p++) {
      if (!(await isPortFree(p))) {
        await closeServer(lock);
        return findTestPort();
      }
    }
    return port;
  };
}

// On some systems (eg. macOS) listening on all addresses succeeds even when
// another server listens on the same port on localhost, so check each address
async function isPortFree(port: number) {
  for (const host of [undefined, '127.0.0.1', '::1']) {
    try {
      const server = await listen(port, host);
      await closeServer(server);
    } catch (err) {
      // Other errors mean that the address isn't available (eg. no IPv6)
      if ((err as NodeJS.ErrnoException).code === 'EADDRINUSE') return false;
    }
  }
  return true;
}

async function tryListen(port: number) {
  try {
    return await listen(port);
  } catch {
    return null;
  }
}

function listen(port: number, host?: string) {
  return new Promise<net.Server>((resolve, reject) => {
    const server = net.createServer();
    // Don't keep the test worker running
    server.unref();
    server.once('error', reject);
    server.listen(port, host, () => resolve(server));
  });
}

function closeServer(server: net.Server) {
  return new Promise<void>(resolve => server.close(() => resolve()));
}
