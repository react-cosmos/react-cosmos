import type http from 'node:http';

type Listener = (...args: any[]) => void;

// Vite adds an upgrade listener to the server it's attached to, for the
// sockets it proxies, and never removes it. This doesn't matter when Vite runs
// its own server, which goes away when Vite restarts. But the Cosmos server
// stays, and a listener from before a restart would answer the same requests
// as the new one. So Vite gets a server that remembers the upgrade listeners
// added to it, which makes it possible to remove them.
export function trackUpgradeListeners(httpServer: http.Server) {
  const listeners: Listener[] = [];

  const server: http.Server = Object.create(httpServer);
  server.on = (event: string, listener: Listener) => {
    if (event === 'upgrade') listeners.push(listener);
    httpServer.on(event, listener);
    return server;
  };

  function removeListeners() {
    listeners
      .splice(0)
      .forEach(listener => httpServer.off('upgrade', listener));
  }

  return { server, removeListeners };
}
