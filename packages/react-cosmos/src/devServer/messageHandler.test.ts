import http from 'node:http';
import net from 'node:net';
import type { Duplex } from 'node:stream';
import retry from '@skidding/async-retry';
import WebSocket, { WebSocketServer } from 'ws';
import { createCosmosConfig } from '../cosmosConfig/createCosmosConfig.js';
import { mockConsole } from '../testHelpers/mockConsole.js';
import { createMessageHandler } from './messageHandler.js';

let httpServer: http.Server;
let msgHandler: ReturnType<typeof createMessageHandler>;
let pluginSocketServer: WebSocketServer;
let url: string;
let upgradeUrls: (string | undefined)[];
const clients: WebSocket[] = [];
const rawSockets: net.Socket[] = [];

beforeEach(async () => {
  httpServer = http.createServer();
  // A renderer on its own port, like Vite with vite.port
  const config = createCosmosConfig(process.cwd(), {
    rendererUrl: 'http://localhost:5050/renderer.html',
  });
  msgHandler = createMessageHandler(httpServer, config);

  pluginSocketServer = new WebSocketServer({ noServer: true });
  httpServer.on('upgrade', handlePluginUpgrade);
  upgradeUrls = [];

  await new Promise<void>(resolve => httpServer.listen(0, resolve));
  url = `ws://localhost:${(httpServer.address() as net.AddressInfo).port}`;
});

afterEach(async () => {
  clients.splice(0).forEach(client => client.terminate());
  rawSockets.splice(0).forEach(socket => socket.destroy());
  msgHandler.close();
  pluginSocketServer.close();
  await new Promise(resolve => httpServer.close(resolve));
});

// A server plugin running its own socket on the Cosmos server, the way Vite
// does for hot reloading
function handlePluginUpgrade(
  req: http.IncomingMessage,
  socket: Duplex,
  head: Buffer
) {
  upgradeUrls.push(req.url);
  if (
    req.headers['sec-websocket-protocol'] === 'vite-hmr' ||
    req.url === '/graphql'
  ) {
    pluginSocketServer.handleUpgrade(req, socket, head, ws => {
      ws.send('plugin');
    });
  }
}

function connect(
  socketUrl: string,
  protocol?: string,
  { origin, host }: { origin?: string; host?: string } = {}
) {
  const headers = host ? { Host: host } : undefined;
  const client = new WebSocket(socketUrl, protocol, { origin, headers });
  clients.push(client);

  const messages: string[] = [];
  client.on('message', msg => messages.push(msg.toString()));

  const opened = new Promise<void>((resolve, reject) => {
    client.once('open', resolve);
    client.once('error', reject);
  });
  return { client, messages, opened };
}

// Asks for a socket that neither Cosmos nor the plugin answers for
async function connectUnanswered() {
  const { port } = httpServer.address() as net.AddressInfo;
  const socket = net.connect(port, 'localhost');
  rawSockets.push(socket);
  socket.write(
    'GET /unanswered HTTP/1.1\r\nHost: localhost\r\n' +
      'Connection: Upgrade\r\nUpgrade: websocket\r\n\r\n'
  );
  await retry(() => expect(upgradeUrls).toEqual(['/unanswered']));
  return socket;
}

function getConnectionCount() {
  return new Promise<number>((resolve, reject) => {
    httpServer.getConnections((err, count) =>
      err ? reject(err) : resolve(count)
    );
  });
}

const serverMessage = JSON.stringify({
  channel: 'server',
  message: { type: 'buildStart' },
});

it('sends server messages to clients connected to the server root', async () => {
  const { messages, opened } = connect(url);
  await opened;

  msgHandler.sendMessage({ type: 'buildStart' });
  await retry(() => expect(messages).toEqual([serverMessage]));
});

it('forwards messages between clients', async () => {
  const client1 = connect(`${url}/`);
  const client2 = connect(url);
  await Promise.all([client1.opened, client2.opened]);

  client1.client.send('hello');
  await retry(() => expect(client2.messages).toEqual(['hello']));
  expect(client1.messages).toEqual([]);
});

it('accepts clients without origin', async () => {
  // E.g. React Native renderers
  await connect(url).opened;
});

it.each([
  // The Cosmos UI and renderers served by Cosmos
  ['localhost:PORT', 'http://localhost:PORT'],
  ['192.168.1.10:PORT', 'http://192.168.1.10:PORT'],
  // Renderers on their own port
  ['127.0.0.1:PORT', 'http://localhost:5050'],
  ['192.168.1.10:PORT', 'http://192.168.1.10:5050'],
  // Pages at localhost connecting to the network address
  ['192.168.1.10:PORT', 'http://localhost:PORT'],
  ['192.168.1.10:PORT', 'http://localhost:5050'],
])('accepts connection to %s from %s', async (host, origin) => {
  const { port } = httpServer.address() as net.AddressInfo;
  const withPort = (str: string) => str.replace('PORT', String(port));
  const headers = { host: withPort(host), origin: withPort(origin) };
  await connect(url, undefined, headers).opened;
});

it.each(['http://evil.example', 'http://localhost:5051', 'null'])(
  'rejects clients from %s',
  async origin => {
    await mockConsole(async ({ expectLog }) => {
      const { port } = httpServer.address() as net.AddressInfo;
      expectLog(
        `[Cosmos] Rejected socket connection from ${origin} to localhost:${port}`
      );
      await expect(connect(url, undefined, { origin }).opened).rejects.toThrow(
        'Unexpected server response: 403'
      );
    });
  }
);

it('leaves connections that ask for a subprotocol to other listeners', async () => {
  const { messages, opened } = connect(`${url}/?token=abc`, 'vite-hmr');
  await opened;
  await retry(() => expect(messages).toEqual(['plugin']));

  msgHandler.sendMessage({ type: 'buildStart' });
  const cosmosClient = connect(url);
  await cosmosClient.opened;
  cosmosClient.client.send('hello');

  // The plugin's client isn't part of the Cosmos message exchange
  const witness = connect(url);
  await witness.opened;
  cosmosClient.client.send('are we done');
  await retry(() => expect(witness.messages).toEqual(['are we done']));
  expect(messages).toEqual(['plugin']);
});

it('leaves connections to other paths to other listeners', async () => {
  const { messages, opened } = connect(`${url}/graphql`);
  await opened;
  await retry(() => expect(messages).toEqual(['plugin']));
});

it('closes connections to other paths when no plugin is listening', async () => {
  httpServer.off('upgrade', handlePluginUpgrade);

  await expect(connect(`${url}/graphql`).opened).rejects.toThrow(
    'socket hang up'
  );
  await retry(async () => expect(await getConnectionCount()).toBe(0));
});

it('keeps running when an unanswered connection is reset', async () => {
  const socket = await connectUnanswered();

  socket.resetAndDestroy();
  await retry(async () => expect(await getConnectionCount()).toBe(0));
});

it('closes unanswered connections once closed', async () => {
  const socket = await connectUnanswered();

  msgHandler.close();
  await new Promise(resolve => socket.once('close', resolve));
  expect(await getConnectionCount()).toBe(0);
});

it('stops handling connections once closed', async () => {
  const upgradeListeners = httpServer.listenerCount('upgrade');
  msgHandler.close();
  expect(httpServer.listenerCount('upgrade')).toBe(upgradeListeners - 1);
});
