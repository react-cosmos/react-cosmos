import { mockCliArgs, unmockCliArgs } from '../../testHelpers/mockYargs.js';
import { createCosmosConfig } from '../createCosmosConfig.js';

afterEach(async () => {
  await unmockCliArgs();
});

it('returns default port retries', () => {
  const { portRetries } = createCosmosConfig(process.cwd());
  expect(portRetries).toBe(10);
});

it('returns custom port retries', () => {
  const { portRetries } = createCosmosConfig(process.cwd(), { portRetries: 3 });
  expect(portRetries).toBe(3);
});

it('returns port retries from --port-retries arg', async () => {
  await mockCliArgs({ portRetries: 0 });
  const { portRetries } = createCosmosConfig(process.cwd(), { portRetries: 3 });
  expect(portRetries).toBe(0);
});
