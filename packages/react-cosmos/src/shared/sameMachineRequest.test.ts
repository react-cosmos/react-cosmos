import type { IncomingMessage } from 'node:http';
import { createCosmosConfig } from '../cosmosConfig/createCosmosConfig.js';
import { mockOsNetworkInterfaces } from '../testHelpers/mockOsNetworkInterfaces.js';
import { isSameMachineRequest } from './sameMachineRequest.js';

mockOsNetworkInterfaces();

// The mocked network interface of this machine is 192.168.1.10
const config = createCosmosConfig(process.cwd());

type Headers = {
  host?: string;
  origin?: string;
  referer?: string;
  'sec-fetch-site'?: string;
};

function createRequest(
  remoteAddress: string,
  headers: Headers,
  method = 'POST'
) {
  return {
    method,
    socket: { remoteAddress },
    headers,
  } as unknown as IncomingMessage;
}

it.each([
  ['127.0.0.1', 'localhost:5000'],
  ['::ffff:127.0.0.1', '127.0.0.1:5000'],
  ['::1', '[::1]:5000'],
  ['127.0.0.1', 'cosmos.localhost:5000'],
  ['127.0.0.1', '0.0.0.0:5000'],
  // The machine's own name (mocked as Cosmos-Mac.local)
  ['127.0.0.1', 'cosmos-mac.local:5000'],
  ['127.0.0.1', 'Cosmos-Mac:5000'],
  // The machine's own network address
  ['192.168.1.10', '192.168.1.10:5000'],
  ['::ffff:192.168.1.10', '192.168.1.10:5000'],
])('accepts request from %s for %s', (remoteAddress, host) => {
  expect(
    isSameMachineRequest(createRequest(remoteAddress, { host }), config)
  ).toBe(true);
});

it.each([
  // Other devices on the network
  ['192.168.1.20', '192.168.1.10:5000'],
  ['::ffff:192.168.1.20', 'localhost:5000'],
  ['fe80::1', '[fe80::1]:5000'],
])('rejects request from %s for %s', (remoteAddress, host) => {
  expect(
    isSameMachineRequest(createRequest(remoteAddress, { host }), config)
  ).toBe(false);
});

it('rejects request without remote address', () => {
  const req = createRequest('', { host: 'localhost:5000' });
  expect(isSameMachineRequest(req, config)).toBe(false);
});

it.each([
  'evil.example:5000',
  'localhost.evil.example:5000',
  '127.0.0.1.evil.example:5000',
  '',
])('rejects request for host "%s"', host => {
  const req = createRequest('127.0.0.1', { host });
  expect(isSameMachineRequest(req, config)).toBe(false);
});

it('rejects request without host', () => {
  const req = createRequest('127.0.0.1', {});
  expect(isSameMachineRequest(req, config)).toBe(false);
});

it('accepts request for configured host', () => {
  const req = createRequest('127.0.0.1', { host: 'cosmos.test:5000' });
  const hostConfig = { ...config, host: 'cosmos.test' };
  expect(isSameMachineRequest(req, hostConfig)).toBe(true);
});

it('accepts request from same origin', () => {
  const req = createRequest('127.0.0.1', {
    host: 'localhost:5000',
    origin: 'http://localhost:5000',
  });
  expect(isSameMachineRequest(req, config)).toBe(true);
});

it.each([
  'http://evil.example',
  'http://localhost:5001',
  'http://127.0.0.1:5000',
  'null',
])('rejects request from origin "%s"', origin => {
  const req = createRequest('127.0.0.1', { host: 'localhost:5000', origin });
  expect(isSameMachineRequest(req, config)).toBe(false);
});

it('accepts request from same origin according to the browser', () => {
  const req = createRequest('127.0.0.1', {
    host: 'localhost:5000',
    origin: 'http://localhost:5000',
    'sec-fetch-site': 'same-origin',
  });
  expect(isSameMachineRequest(req, config)).toBe(true);
});

it.each(['same-site', 'cross-site', 'none'])(
  'rejects request from "%s" according to the browser',
  fetchSite => {
    // Pages on other ports of localhost are "same-site"
    const req = createRequest('127.0.0.1', {
      host: 'localhost:5000',
      origin: 'http://localhost:5000',
      'sec-fetch-site': fetchSite,
    });
    expect(isSameMachineRequest(req, config)).toBe(false);
  }
);

it('accepts GET request with referrer from same origin', () => {
  const req = createRequest(
    '192.168.1.10',
    {
      host: '192.168.1.10:5000',
      referer: 'http://192.168.1.10:5000/renderer.html',
    },
    'GET'
  );
  expect(isSameMachineRequest(req, config)).toBe(true);
});

it('rejects GET request with referrer from another origin', () => {
  const req = createRequest(
    '127.0.0.1',
    { host: 'localhost:5000', referer: 'http://evil.example/' },
    'GET'
  );
  expect(isSameMachineRequest(req, config)).toBe(false);
});

it('rejects GET request without origin or referrer', () => {
  // Any website can send one, e.g. via <img referrerpolicy="no-referrer">
  const req = createRequest('127.0.0.1', { host: 'localhost:5000' }, 'GET');
  expect(isSameMachineRequest(req, config)).toBe(false);
});
