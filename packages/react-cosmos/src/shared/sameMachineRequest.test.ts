import '../testHelpers/mockOsNetworkInterfaces.js';

import type { IncomingMessage } from 'node:http';
import { createCosmosConfig } from '../cosmosConfig/createCosmosConfig.js';
import { isSameMachineRequest } from './sameMachineRequest.js';

// The mocked network interface of this machine is 192.168.1.10
const config = createCosmosConfig(process.cwd());

function createRequest(
  remoteAddress: string,
  headers: { host?: string; origin?: string }
) {
  return { socket: { remoteAddress }, headers } as unknown as IncomingMessage;
}

it.each([
  ['127.0.0.1', 'localhost:5000'],
  ['::ffff:127.0.0.1', '127.0.0.1:5000'],
  ['::1', '[::1]:5000'],
  ['127.0.0.1', 'cosmos.localhost:5000'],
  ['127.0.0.1', '0.0.0.0:5000'],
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
