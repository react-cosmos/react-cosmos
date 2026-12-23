import net from 'node:net';

// Some machines, like containers, have no IPv6 loopback address
export function hasIPv6Loopback() {
  return new Promise<boolean>(resolve => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(0, '::1', () => server.close(() => resolve(true)));
  });
}
