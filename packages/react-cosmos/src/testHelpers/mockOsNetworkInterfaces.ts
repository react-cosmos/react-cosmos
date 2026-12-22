import type { NetworkInterfaceInfo } from 'node:os';
import { vi } from 'vitest';

const en0: NetworkInterfaceInfo = {
  address: '192.168.1.10',
  netmask: '255.255.255.0',
  family: 'IPv4',
  mac: '00:00:00:00:00:00',
  internal: false,
  cidr: '192.168.1.10/24',
};

let mocked = false;

vi.mock('node:os', async () => {
  const actual = await vi.importActual<typeof import('node:os')>('node:os');
  const mock = {
    ...actual,
    hostname: () => (mocked ? 'Cosmos-Mac.local' : actual.hostname()),
    networkInterfaces: () =>
      mocked ? { en0: [en0] } : actual.networkInterfaces(),
  };
  return { ...mock, default: mock };
});

export function mockOsNetworkInterfaces() {
  mocked = true;
}
