// Registers the module mocks from react-cosmos before any test file is loaded, so
// that tests can import mock helpers and the code under test in any order. Mocks
// must fall back to the original module until a test activates them, because
// they are registered in all react-cosmos tests.
import.meta.glob('./packages/react-cosmos/src/testHelpers/mock*.ts', {
  eager: true,
});
