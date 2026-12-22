import type { IncomingMessage, ServerResponse } from 'node:http';
import net from 'node:net';
import type { CosmosConfig } from '../cosmosConfig/types.js';

const blockedMessage =
  'Files can only be opened from Cosmos at localhost, an IP address or a local host name';

// Endpoints that open files in the code editor only accept requests from pages
// served by Cosmos, because any website open in the browser can send requests
// to the dev server
export function openFileGuard(config: CosmosConfig) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (isSameOriginRequest(req, config)) return next();

    // Logged as well, because error overlays don't show the response
    console.log(`[Cosmos] ${blockedMessage}`);
    res.statusCode = 403;
    res.end(blockedMessage);
  };
}

export function isSameOriginRequest(
  req: IncomingMessage,
  config: CosmosConfig
) {
  // HTTP/2 requests, like those to Vite's own HTTPS server, have no Host header
  const hostHeader = req.headers.host ?? req.headers[':authority'];
  const host =
    typeof hostHeader === 'string' && parseUrl(`http://${hostHeader}`);
  // Websites that rebind their domain to a local address (DNS rebinding) are
  // the same origin for the browser, so the host has to be local too
  if (!host || !isLocalHostname(host.hostname, config)) return false;

  // Browsers say where a request comes from when they send it to localhost or
  // to an HTTPS server
  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite !== undefined) return fetchSite === 'same-origin';

  // Over HTTP to other hosts, like the machine's network address, they send
  // Origin with POST and cross-origin requests, and Referer unless the page
  // hides it
  const { origin, referer } = req.headers;
  if (origin !== undefined) return parseUrl(origin)?.host === host.host;
  if (referer !== undefined) return parseUrl(referer)?.host === host.host;

  // A GET request without these headers could come from any website (e.g. an
  // image whose page hides the referrer), while other requests without them
  // don't come from browsers
  return req.method !== 'GET' && req.method !== 'HEAD';
}

function isLocalHostname(hostname: string, config: CosmosConfig) {
  // Public DNS can't point IP addresses, single-label names (e.g. my-laptop)
  // and .local names to the machine
  const name = hostname.replace(/\.$/, '');
  return (
    name.startsWith('[') ||
    net.isIP(name) !== 0 ||
    !name.includes('.') ||
    name.endsWith('.localhost') ||
    name.endsWith('.local') ||
    name === config.host?.toLowerCase()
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
