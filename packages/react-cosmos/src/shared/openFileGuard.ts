import type { IncomingMessage, ServerResponse } from 'node:http';
import type { CosmosConfig } from '../cosmosConfig/types.js';
import { isSameMachineRequest } from './sameMachineRequest.js';

const blockedMessage =
  'Files can only be opened from pages served by Cosmos on this machine';

// Any website open in the browser and any device on the network can send
// requests to the dev server
export function openFileGuard(config: CosmosConfig) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (isSameMachineRequest(req, config) && isSameOriginRequest(req))
      return next();

    // Logged as well, because error overlays don't show the response
    console.log(`[Cosmos] ${blockedMessage}`);
    res.statusCode = 403;
    res.end(blockedMessage);
  };
}

export function isSameOriginRequest(req: IncomingMessage) {
  // Browsers say where a request comes from when they send it to localhost or
  // to an HTTPS server
  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite !== undefined) return fetchSite === 'same-origin';

  // Over HTTP to other hosts, like the machine's network address, they send
  // Origin with POST and cross-origin requests, and Referer unless the page
  // hides it. HTTP/2 requests have :authority instead of Host.
  const hostHeader = req.headers.host ?? req.headers[':authority'];
  const host =
    typeof hostHeader === 'string' && parseUrl(`http://${hostHeader}`)?.host;
  const isSameHost = (url: string) => !!host && parseUrl(url)?.host === host;
  const { origin, referer } = req.headers;
  if (origin !== undefined) return isSameHost(origin);
  if (referer !== undefined) return isSameHost(referer);

  // A GET request without these headers could come from any website (e.g. an
  // image whose page hides the referrer), while other requests without them
  // don't come from browsers
  return req.method !== 'GET' && req.method !== 'HEAD';
}

function parseUrl(url: string) {
  try {
    return new URL(url);
  } catch {
    // Opaque origins, like "null", never match
    return null;
  }
}
