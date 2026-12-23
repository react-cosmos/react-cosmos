import { createCosmosConfig } from '../cosmosConfig/createCosmosConfig.js';
import { mockOsNetworkInterfaces } from '../testHelpers/mockOsNetworkInterfaces.js';
import { getPlaygroundUrls } from './playgroundUrl.js';

mockOsNetworkInterfaces();

it('returns localhost URL by default', () => {
  const config = createCosmosConfig(process.cwd());
  expect(getPlaygroundUrls(config)).toEqual(['http://localhost:5000']);
});

it('returns localhost and IP address URLs on all addresses', () => {
  const config = createCosmosConfig(process.cwd(), { host: '0.0.0.0' });
  expect(getPlaygroundUrls(config)).toEqual([
    'http://localhost:5000',
    'http://192.168.1.10:5000',
  ]);
});

it('returns custom host URL', () => {
  const config = createCosmosConfig(process.cwd(), { host: 'my-laptop' });
  expect(getPlaygroundUrls(config)).toEqual(['http://my-laptop:5000']);
});

it('returns custom IPv6 host URL', () => {
  const config = createCosmosConfig(process.cwd(), { host: '::1' });
  expect(getPlaygroundUrls(config)).toEqual(['http://[::1]:5000']);
});
