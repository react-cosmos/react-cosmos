import type { IncomingHttpHeaders, IncomingMessage } from 'node:http';
import { isSameOriginRequest } from './openFileGuard.js';

function createRequest(headers: IncomingHttpHeaders, method = 'POST') {
  return { method, headers } as IncomingMessage;
}

it('accepts request from same origin', () => {
  const req = createRequest({
    host: 'localhost:5000',
    origin: 'http://localhost:5000',
  });
  expect(isSameOriginRequest(req)).toBe(true);
});

it('accepts HTTP/2 request from same origin', () => {
  const req = createRequest({
    ':authority': 'localhost:5000',
    origin: 'https://localhost:5000',
  });
  expect(isSameOriginRequest(req)).toBe(true);
});

it.each(['http://localhost:5001', 'http://evil.example', 'null'])(
  'rejects request from origin "%s"',
  origin => {
    const req = createRequest({ host: 'localhost:5000', origin });
    expect(isSameOriginRequest(req)).toBe(false);
  }
);

it('rejects request without host', () => {
  const req = createRequest({ origin: 'null' });
  expect(isSameOriginRequest(req)).toBe(false);
});

it('accepts request from same origin according to the browser', () => {
  const req = createRequest({
    host: 'localhost:5000',
    'sec-fetch-site': 'same-origin',
  });
  expect(isSameOriginRequest(req)).toBe(true);
});

it('rejects request from same site according to the browser', () => {
  // Pages on other ports of localhost are "same-site"
  const req = createRequest({
    host: 'localhost:5000',
    origin: 'http://localhost:5000',
    'sec-fetch-site': 'same-site',
  });
  expect(isSameOriginRequest(req)).toBe(false);
});

it('accepts GET request with referrer from same origin', () => {
  const req = createRequest(
    {
      host: '192.168.1.10:5000',
      referer: 'http://192.168.1.10:5000/renderer.html',
    },
    'GET'
  );
  expect(isSameOriginRequest(req)).toBe(true);
});

it('rejects GET request with referrer from another origin', () => {
  const req = createRequest(
    { host: 'localhost:5000', referer: 'http://evil.example/' },
    'GET'
  );
  expect(isSameOriginRequest(req)).toBe(false);
});

it('rejects GET request without origin or referrer', () => {
  // Any website can send one, e.g. via <img referrerpolicy="no-referrer">
  const req = createRequest({ host: 'localhost:5000' }, 'GET');
  expect(isSameOriginRequest(req)).toBe(false);
});

it('accepts POST request without origin or referrer', () => {
  // Browsers always send Origin with POST requests, so this isn't one
  const req = createRequest({ host: 'localhost:5000' });
  expect(isSameOriginRequest(req)).toBe(true);
});
