import { mockCliArgs, unmockCliArgs } from '../../testHelpers/mockYargs.js';
import { createCosmosConfig } from '../createCosmosConfig.js';

afterEach(async () => {
  await unmockCliArgs();
});

it('defaults lazy to false', () => {
  const config = createCosmosConfig(process.cwd());
  expect(config.lazy).toBe(false);
});

it('uses --lazy CLI arg', async () => {
  await mockCliArgs({ lazy: true });

  const config = createCosmosConfig(process.cwd());
  expect(config.lazy).toBe(true);
});
