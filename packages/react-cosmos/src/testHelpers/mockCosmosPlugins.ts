import type { CosmosPluginConfig } from 'react-cosmos-core';
import { vi } from 'vitest';

type ActualApi = typeof import('../cosmosPlugin/findCosmosPluginConfigs.js');

type MockApi = ActualApi & {
  __mockCosmosPluginConfigs: (configs: CosmosPluginConfig[]) => void;
};

vi.mock('../cosmosPlugin/findCosmosPluginConfigs.js', async () => {
  const actual = await vi.importActual<ActualApi>(
    '../cosmosPlugin/findCosmosPluginConfigs.js'
  );
  let pluginConfigs: null | CosmosPluginConfig[] = null;

  return {
    async findCosmosPluginConfigs(
      ...args: Parameters<ActualApi['findCosmosPluginConfigs']>
    ) {
      return pluginConfigs ?? actual.findCosmosPluginConfigs(...args);
    },

    __mockCosmosPluginConfigs(configs: CosmosPluginConfig[]) {
      pluginConfigs = configs;
    },
  };
});

export async function mockCosmosPlugins(configs: CosmosPluginConfig[]) {
  (await importMocked()).__mockCosmosPluginConfigs(configs);
}

async function importMocked() {
  return import('../cosmosPlugin/findCosmosPluginConfigs.js') as Promise<MockApi>;
}
