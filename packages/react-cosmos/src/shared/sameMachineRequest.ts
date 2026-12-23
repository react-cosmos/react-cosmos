import type { IncomingMessage } from 'node:http';
import * as os from 'node:os';
import type { CosmosConfig } from '../cosmosConfig/types.js';
import { isSameOriginRequest } from './openFileGuard.js';

// Some endpoints act on the machine running Cosmos, like opening a file in
// the code editor. The dev server can be reached from other devices on the
// network, and any website open in the browser can send requests to it, so
// these endpoints only accept requests that:
// 1. Come from this machine.
// 2. Address this machine by a local name or address, which websites that
//    rebind their domain to a local address can't do (DNS rebinding).
// 3. Come from a page served by the same origin, if they come from a browser.
export function isSameMachineRequest(
  req: IncomingMessage,
  config: CosmosConfig
) {
  return (
    isLocalAddress(req.socket.remoteAddress) &&
    isLocalHost(req.headers.host, config) &&
    isSameOriginRequest(req)
  );
}

function isLocalAddress(address: string | undefined) {
  if (!address) return false;

  const ip = normalizeIp(address);
  return isLoopbackIp(ip) || getInterfaceIps().includes(ip);
}

function isLocalHost(host: string | undefined, config: CosmosConfig) {
  const hostname = host && parseHostname(host);
  if (!hostname) return false;

  return (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    isLoopbackIp(hostname) ||
    isWildcardIp(hostname) ||
    getInterfaceIps().includes(hostname) ||
    getMachineNames().includes(hostname) ||
    (config.host !== null && hostname === normalizeIp(config.host))
  );
}

function parseHostname(host: string) {
  try {
    return normalizeIp(new URL(`http://${host}`).hostname);
  } catch {
    return null;
  }
}

function getInterfaceIps() {
  return Object.values(os.networkInterfaces()).flatMap(nets =>
    (nets ?? []).map(net => normalizeIp(net.address))
  );
}

// The machine's own name, which macOS and many Linux setups also answer to
// with .local on the network (e.g. my-laptop.local)
function getMachineNames() {
  const name = os
    .hostname()
    .toLowerCase()
    .replace(/\.local$/, '');
  return [name, `${name}.local`];
}

function normalizeIp(address: string) {
  // IPv6 hostnames are wrapped in brackets, and IPv4 clients of dual-stack
  // servers have IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1)
  return address
    .toLowerCase()
    .replace(/^\[(.*)\]$/, '$1')
    .replace(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/, '$1');
}

function isLoopbackIp(ip: string) {
  return ip === '::1' || /^127\.\d+\.\d+\.\d+$/.test(ip);
}

function isWildcardIp(ip: string) {
  // Browsers on macOS and Linux reach the local machine at 0.0.0.0
  return ip === '0.0.0.0' || ip === '::';
}
