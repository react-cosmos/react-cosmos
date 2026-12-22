// Load this with `await vi.hoisted(() => import(…))` in tests, so that the mock
// is registered before the modules under test are imported.

import { vi } from 'vitest';

function osMock() {
  return {
    networkInterfaces: vitest.fn(() => ({
      en0: [
        {
          address: '192.168.1.10',
          netmask: '255.255.255.0',
          family: 'IPv4',
          mac: '00:00:00:00:00:00',
          internal: false,
          cidr: '192.168.1.10/24',
        },
      ],
    })),
  };
}

vi.mock('node:os', osMock);
vi.mock('os', osMock);
