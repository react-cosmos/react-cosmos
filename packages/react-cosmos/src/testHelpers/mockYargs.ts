import { vi } from 'vitest';

vi.mock('yargs/yargs', async () => {
  const { default: actual } = await vi.importActual<{
    default: typeof import('yargs/yargs');
  }>('yargs/yargs');
  let argv: null | {} = null;

  const mockYargs = () => ({
    boolean: () => mockYargs(),
    string: () => mockYargs(),
    parseSync: () => argv,
  });

  const yargs = (...args: Parameters<typeof actual>) =>
    argv ? mockYargs() : actual(...args);

  yargs.__mockArgsv = (newArgv: {}) => {
    argv = newArgv;
  };

  return { default: yargs };
});

export async function mockCliArgs(cliArgs: {}) {
  (await importMocked()).default.__mockArgsv(cliArgs);
}

export async function unmockCliArgs() {
  (await importMocked()).default.__mockArgsv({});
}

async function importMocked() {
  return import('yargs/yargs');
}
