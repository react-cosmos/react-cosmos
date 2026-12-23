import type http from 'http';
import type { Duplex } from 'stream';
import type { ServerMessage } from 'react-cosmos-core';
import { pickRendererUrl, serverSocketMessage } from 'react-cosmos-core';
import WebSocket, { WebSocketServer } from 'ws';
import type { CosmosConfig } from '../cosmosConfig/types.js';

export function createMessageHandler(
  httpServer: http.Server,
  config: CosmosConfig
) {
  const wss = new WebSocketServer({ noServer: true });
  const rendererOrigin = getRendererOrigin(config);
  const rejectedOrigins = new Set<string>();
  const otherSockets = new Set<Duplex>();

  // Server plugins can run their own sockets on the Cosmos server (eg. Vite's
  // hot reloading), so only Cosmos connections are handled here and all other
  // upgrade requests are left to the plugins' own listeners
  function handleUpgrade(
    req: http.IncomingMessage,
    socket: Duplex,
    head: Buffer
  ) {
    if (isCosmosSocketRequest(req)) {
      if (!isAllowedOrigin(req, rendererOrigin)) {
        // Logged once per origin, because pages can keep reconnecting
        const { origin, host } = req.headers;
        if (!rejectedOrigins.has(origin!)) {
          rejectedOrigins.add(origin!);
          console.log(
            `[Cosmos] Rejected socket connection from ${origin} to ${host}`
          );
        }
        socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
        return;
      }

      wss.handleUpgrade(req, socket, head, ws => {
        wss.emit('connection', ws, req);
      });
    } else if (httpServer.listenerCount('upgrade') === 1) {
      // No plugin is listening, so nobody else can answer this request
      socket.destroy();
    } else {
      // A request that no plugin answers is left with no one to look after it.
      // Without an error listener the server crashes when the client drops
      // the connection, and a connection left open keeps the server from
      // closing.
      socket.on('error', () => {});
      socket.once('close', () => otherSockets.delete(socket));
      otherSockets.add(socket);
    }
  }
  httpServer.on('upgrade', handleUpgrade);

  wss.on('connection', ws => {
    // Forward commands between connected clients. Parties involved can be the
    // - The Cosmos UI, which acts as a remote control
    // - The web iframe or the React Native component renderers
    ws.on('message', msg => {
      wss.clients.forEach(client => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(msg.toString());
        }
      });
    });
  });

  function sendMessage(msg: ServerMessage) {
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(serverSocketMessage(msg)));
      }
    });
  }

  function close() {
    httpServer.off('upgrade', handleUpgrade);
    wss.clients.forEach(client => client.close());
    wss.close();
    otherSockets.forEach(socket => socket.destroy());
  }

  return { sendMessage, close };
}

// The Cosmos UI and the renderers connect to the server root and don't ask for
// a subprotocol
function isCosmosSocketRequest(req: http.IncomingMessage) {
  const pathname = (req.url ?? '/').split('?')[0];
  return pathname === '/' && !req.headers['sec-websocket-protocol'];
}

// Any website open in the browser can connect to the dev server, so browsers
// can only connect from the Cosmos UI or from the renderer
function isAllowedOrigin(
  req: http.IncomingMessage,
  rendererOrigin: URL | null
) {
  // Native apps and other programs don't send an Origin header
  const { origin, host } = req.headers;
  if (origin === undefined) return true;

  const from = parseUrl(origin);
  const to = host && parseUrl(`http://${host}`);
  if (!from || !to) return false;

  // Renderers can run on their own port (eg. Vite with vite.port or Next.js),
  // and pages on this machine can be opened at localhost while the socket URL
  // uses the network address (eg. the full screen renderer with --host)
  const ports = [to.port, rendererOrigin?.port];
  const hostnames = [to.hostname, rendererOrigin?.hostname];
  return (
    ports.includes(from.port) &&
    (hostnames.includes(from.hostname) || isLoopback(from.hostname))
  );
}

function getRendererOrigin(config: CosmosConfig) {
  const rendererUrl = pickRendererUrl(config.rendererUrl, 'dev');
  // Relative renderer URLs share the Cosmos server's origin
  return rendererUrl ? parseUrl(rendererUrl) : null;
}

function isLoopback(hostname: string) {
  return (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname === '[::1]' ||
    /^127\.\d+\.\d+\.\d+$/.test(hostname)
  );
}

function parseUrl(url: string) {
  try {
    return new URL(url);
  } catch {
    // Opaque origins, like "null", never match
    return null;
  }
}
