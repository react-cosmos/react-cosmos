import * as os from 'node:os';
import type { CosmosConfig } from '../cosmosConfig/types.js';

const wildcardHosts = new Set([
  '0.0.0.0',
  '::',
  '0000:0000:0000:0000:0000:0000:0000:0000',
]);

export function isWildcardHost(host: string) {
  return wildcardHosts.has(host);
}

export function getServerHost(config: CosmosConfig) {
  // The server only listens on 127.0.0.1 by default, and localhost can resolve
  // to ::1 first for clients that don't fall back to IPv4
  if (config.host === null) return '127.0.0.1';
  if (isWildcardHost(config.host)) return getIpAddress();
  // IPv6 addresses go in brackets in URLs
  return config.host.includes(':') ? `[${config.host}]` : config.host;
}

export function getServerAddress(config: CosmosConfig) {
  return `${getServerHost(config)}:${config.port}`;
}

function getIpAddress() {
  const nets = os.networkInterfaces();

  for (const name of Object.keys(nets)) {
    if (nets[name]) {
      for (const net of nets[name]) {
        // Skip over non-IPv4 and internal (i.e. 127.0.0.1) addresses
        // 'IPv4' is in Node <= 17, from 18 it's a number 4 or 6
        const familyV4Value = typeof net.family === 'string' ? 'IPv4' : 4;
        if (net.family === familyV4Value && !net.internal) {
          return net.address;
        }
      }
    }
  }

  return '127.0.0.1';
}
