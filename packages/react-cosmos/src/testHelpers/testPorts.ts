import net from 'node:net';

// Room for a test to try the ports that follow the one it gets
const PORTS_PER_TEST = 20;

// Tests of port retries need a port with free ports after it. Ports assigned
// by the OS don't work, because the next ones go to tests running in parallel.
// So each test file uses its own range, below the OS ones (32768+ on Linux).
export function createTestPortFinder(firstPort: number) {
  let nextPort = firstPort;

  return async function findTestPort(): Promise<number> {
    const port = nextPort;
    nextPort += PORTS_PER_TEST;
    return (await isPortFree(port)) ? port : findTestPort();
  };
}

function isPortFree(port: number) {
  return new Promise<boolean>(resolve => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, () => server.close(() => resolve(true)));
  });
}
