import type { CosmosRendererUrl } from 'react-cosmos-core';

interface HttpsOptions {
  keyPath: string;
  certPath: string;
}

export type CosmosDomConfig = {
  containerQuerySelector: null | string;
};

export type CosmosConfig = {
  exportPath: string;
  detectLocalPlugins: boolean;
  disablePlugins: boolean;
  dom: CosmosDomConfig;
  // Used with React Native and in custom integrations, exposeImports specifies
  // whether (and where when passed a string) to generate a file that exposes
  // the user imports and config required for the Cosmos renderer (fixtures,
  // decorators, etc.) When a path is specified it requires a file extension.
  exposeImports: boolean | string;
  fixtureFileSuffix: string;
  fixturesDir: string;
  globalImports: string[];
  // Null listens on localhost only
  host: null | string;
  https: boolean;
  httpsOptions: null | HttpsOptions;
  ignore: string[];
  lazy: boolean;
  port: number;
  portRetries: number;
  plugins: string[];
  publicUrl: string;
  rendererUrl: CosmosRendererUrl;
  rootDir: string;
  staticPath: null | string;
  watchDirs: string[];
  // Plugin configs
  [option: string]: unknown;
  // UI plugin configs
  ui: {
    [pluginName: string]: {};
  };
};

export type CosmosDomConfigInput = Partial<CosmosDomConfig>;
export type CosmosConfigInput = Partial<
  CosmosConfig & {
    // Deprecated
    hostname: null | string;
  }
>;
