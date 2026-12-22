import { createCosmosConfig } from '../createCosmosConfig.js';

const { mockCliArgs, unmockCliArgs } = await vi.hoisted(
  () => import('../../testHelpers/mockYargs.js')
);

afterEach(async () => {
  await unmockCliArgs();
});

it('returns default port', () => {
  const { port } = createCosmosConfig(process.cwd());
  expect(port).toBe(5000);
});

it('returns custom port', () => {
  const { port } = createCosmosConfig(process.cwd(), { port: 8989 });
  expect(port).toBe(8989);
});

it('returns port from --port arg', async () => {
  await mockCliArgs({ port: 1337 });
  const { port } = createCosmosConfig(process.cwd());
  expect(port).toBe(1337);
});
