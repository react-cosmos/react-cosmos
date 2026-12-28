import net from 'node:net';
import { isWildcardHost } from '../shared/serverAddress.js';

const PROBE_TIMEOUT = 500;

// Binding a port only fails when another server holds the same address. On
// some systems (eg. macOS) a server listening on all addresses and another
// one listening on localhost can both bind the same port, and then it's
// unclear which of them a browser reaches. So before binding a port we also
// check that nothing answers on it at the addresses our clients would use.
export async function isPortInUse(port: number, host: null | string) {
  const hosts = host === null || isWildcardHost(host) ? loopbackHosts : [host];
  const results = await Promise.all(hosts.map(h => canConnect(port, h)));
  return results.includes(true);
}

const loopbackHosts = ['127.0.0.1', '::1'];

function canConnect(port: number, host: string) {
  return new Promise<boolean>(resolve => {
    const socket = net.connect({ port, host });

    function done(connected: boolean) {
      socket.destroy();
      resolve(connected);
    }

    socket.once('connect', () => done(true));
    // Most of the time this is a refused connection, but any other failure
    // (like an unavailable address family) also means nobody is answering
    socket.once('error', () => done(false));
    socket.setTimeout(PROBE_TIMEOUT, () => done(false));
  });
}
