// Registers the module mocks from react-cosmos before any test file is loaded, so
// that tests can import mock helpers and the code under test in any order. Mocks
// must fall back to the original module until a test activates them, because
// they are registered in all tests.
import.meta.glob('./packages/react-cosmos/src/testHelpers/mock*.ts', {
  eager: true,
});

// Tests from other packages import the mock helpers from the package entry point,
// which is a separate copy of the helpers when it points to dist.
import 'react-cosmos/vitest.js';
