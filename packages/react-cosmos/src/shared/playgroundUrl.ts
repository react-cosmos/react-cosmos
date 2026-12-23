import type { CosmosConfig } from '../cosmosConfig/types.js';
import { getServerAddress, isWildcardHost } from './serverAddress.js';

export function getPlaygroundUrls(config: CosmosConfig) {
  const protocol = config.https ? 'https' : 'http';
  const localUrl = `${protocol}://localhost:${config.port}`;
  if (config.host === null) return [localUrl];

  const url = `${protocol}://${getServerAddress(config)}`;
  return isWildcardHost(config.host) ? [localUrl, url] : [url];
}

export function logPlaygroundUrls(config: CosmosConfig) {
  const urls = getPlaygroundUrls(config).join(' or ');
  const hint =
    config.host === null
      ? ' (use --host to open Cosmos from other devices)'
      : '';
  console.log(`[Cosmos] See you at ${urls}${hint}`);
}
