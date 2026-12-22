import { createCosmosConfig } from '../createCosmosConfig.js';

const { mockCliArgs, unmockCliArgs } = await vi.hoisted(
  () => import('../../testHelpers/mockYargs.js')
);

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
