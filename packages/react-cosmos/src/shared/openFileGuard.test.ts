import type { IncomingHttpHeaders, IncomingMessage } from 'node:http';
import { createCosmosConfig } from '../cosmosConfig/createCosmosConfig.js';
import { isSameOriginRequest } from './openFileGuard.js';

const config = createCosmosConfig(process.cwd());

function createRequest(headers: IncomingHttpHeaders, method = 'POST') {
  return { method, headers } as IncomingMessage;
}

it.each([
  'localhost:5000',
  'localhost.:5000',
  'cosmos.localhost:5000',
  '127.0.0.1:5000',
  '[::1]:5000',
  // The machine's name or network address, e.g. when opened on a phone
  'my-laptop:5000',
  'my-laptop.local:5000',
  '192.168.1.10:5000',
])('accepts request for host "%s"', host => {
  expect(isSameOriginRequest(createRequest({ host }), config)).toBe(true);
});

it.each([
  // Websites that rebind their domain to a local address
  'evil.example:5000',
  '127.0.0.1.evil.example:5000',
  '',
])('rejects request for host "%s"', host => {
  expect(isSameOriginRequest(createRequest({ host }), config)).toBe(false);
});

it('rejects request without host', () => {
  expect(isSameOriginRequest(createRequest({}), config)).toBe(false);
});

it('accepts HTTP/2 request for local host', () => {
  const req = createRequest({ ':authority': 'localhost:5000' });
  expect(isSameOriginRequest(req, config)).toBe(true);
});

it('accepts request for configured host', () => {
  const req = createRequest({ host: 'cosmos.test:5000' });
  const hostConfig = { ...config, host: 'cosmos.test' };
  expect(isSameOriginRequest(req, hostConfig)).toBe(true);
});

it('accepts request from same origin', () => {
  const req = createRequest({
    host: 'localhost:5000',
    origin: 'http://localhost:5000',
  });
  expect(isSameOriginRequest(req, config)).toBe(true);
});

it.each(['http://localhost:5001', 'null'])(
  'rejects request from origin "%s"',
  origin => {
    const req = createRequest({ host: 'localhost:5000', origin });
    expect(isSameOriginRequest(req, config)).toBe(false);
  }
);

it('accepts request from same origin according to the browser', () => {
  const req = createRequest({
    host: 'localhost:5000',
    'sec-fetch-site': 'same-origin',
  });
  expect(isSameOriginRequest(req, config)).toBe(true);
});

it('rejects request from same site according to the browser', () => {
  // Pages on other ports of localhost are "same-site"
  const req = createRequest({
    host: 'localhost:5000',
    origin: 'http://localhost:5000',
    'sec-fetch-site': 'same-site',
  });
  expect(isSameOriginRequest(req, config)).toBe(false);
});

it('accepts GET request with referrer from same origin', () => {
  const req = createRequest(
    {
      host: '192.168.1.10:5000',
      referer: 'http://192.168.1.10:5000/renderer.html',
    },
    'GET'
  );
  expect(isSameOriginRequest(req, config)).toBe(true);
});

it('rejects GET request with referrer from another origin', () => {
  const req = createRequest(
    { host: 'localhost:5000', referer: 'http://evil.example/' },
    'GET'
  );
  expect(isSameOriginRequest(req, config)).toBe(false);
});

it('rejects GET request without origin or referrer', () => {
  // Any website can send one, e.g. via <img referrerpolicy="no-referrer">
  const req = createRequest({ host: 'localhost:5000' }, 'GET');
  expect(isSameOriginRequest(req, config)).toBe(false);
});
