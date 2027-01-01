import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

function testFiles(pkg) {
  return [
    `packages/${pkg}/src/**/__tests__/**/*.{ts,tsx}`,
    `packages/${pkg}/src/**/?(*.)test.{ts,tsx}`,
  ];
}

const jsdomTests = [
  ...testFiles('react-cosmos-renderer'),
  ...testFiles('react-cosmos-ui'),
  'packages/react-cosmos/src/getFixtures/getFixtures.test.ts',
  'packages/react-cosmos-next/src/NextErrorCatch.test.tsx',
  'packages/react-cosmos-next/src/NextRendererProvider.test.tsx',
];
const serverTests = testFiles('react-cosmos');
const pluginTests = testFiles('react-cosmos-plugin-*');

export default defineConfig({
  oxc: {
    jsx: {
      runtime: 'automatic',
    },
  },
  resolve: {
    alias: {
      'next/navigation': fileURLToPath(
        new URL(
          './packages/react-cosmos-next/src/testMocks/nextNavigation.ts',
          import.meta.url
        )
      ),
    },
  },
  test: {
    // Globals were enabled to make it easier to migrate from Jest to Vitest
    globals: true,
    setupFiles: ['./vitest-setup.js'],
    testTimeout: 10_000,
    pool: 'threads',
    // Disabling isolation makes tests faster but breaks tests in some packages.
    // react-cosmos-core and react-cosmos-renderer tests pass without isolation,
    // but react-cosmos-ui and react-cosmos tests fail due to mocking issues.
    // Potentially relevant: https://github.com/vitest-dev/vitest/issues/4894
    isolate: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: [...testFiles('*'), 'scripts/**/?(*.)test.ts'],
          exclude: [...jsdomTests, ...serverTests, ...pluginTests],
        },
      },
      {
        extends: true,
        test: {
          name: 'server',
          environment: 'node',
          setupFiles: ['./vitest-setup-mocks.js'],
          include: serverTests,
          exclude: jsdomTests,
        },
      },
      {
        extends: true,
        test: {
          name: 'plugins',
          environment: 'node',
          // Plugins use the public test helpers, like third-party plugins would
          setupFiles: ['react-cosmos/vitest.js'],
          include: pluginTests,
        },
      },
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: jsdomTests,
        },
      },
    ],
    coverage: {
      include: [
        'packages/*/src/**/*.{ts,tsx}',
        '!**/__fixtures__/**',
        '!**/*.fixture.{js,ts,tsx}',
        '!**/cosmos.decorator.{js,ts,tsx}',
        '!**/testHelpers/**',
        '!**/testMocks/**',
        '!**/@types/**',
        // Ignore coverage from dark launched plugins
        '!packages/react-cosmos-ui/src/plugins/PluginList/**',
        '!packages/react-cosmos-ui/src/plugins/RendererSelect/**',
      ],
    },
  },
});
