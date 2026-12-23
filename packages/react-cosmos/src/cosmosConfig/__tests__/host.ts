import { mockCliArgs, unmockCliArgs } from '../../testHelpers/mockYargs.js';
import { createCosmosConfig } from '../createCosmosConfig.js';

afterEach(async () => {
  await unmockCliArgs();
});

it('returns default host', () => {
  const { host } = createCosmosConfig(process.cwd());
  expect(host).toBe(null);
});

it('returns custom host', () => {
  const { host } = createCosmosConfig(process.cwd(), {
    host: 'localhost',
  });
  expect(host).toBe('localhost');
});

it('returns host from --host arg', async () => {
  await mockCliArgs({ host: '192.168.1.10' });
  const { host } = createCosmosConfig(process.cwd());
  expect(host).toBe('192.168.1.10');
});

it('returns all addresses from --host arg without value', async () => {
  await mockCliArgs({ host: '' });
  const { host } = createCosmosConfig(process.cwd());
  expect(host).toBe('0.0.0.0');
});
