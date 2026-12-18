import path from 'node:path';
import type { Express, Request, Response } from 'express';
import express from 'express';
import type { CosmosPluginConfig } from 'react-cosmos-core';
import type { CosmosConfig } from '../cosmosConfig/types.js';
import type { CosmosPlatform } from '../cosmosPlugin/types.js';
import { getDevPlaygroundHtml } from '../shared/playgroundHtml.js';
import { sendFile } from '../shared/sendFile.js';
import { getStaticPath } from '../shared/staticPath.js';
import { resolve } from '../utils/resolve.js';

export async function createExpressApp(
  platform: CosmosPlatform,
  config: CosmosConfig,
  pluginConfigs: CosmosPluginConfig[]
): Promise<Express> {
  const app = express();

  app.get('/', async (_: Request, res: Response) => {
    res.send(await getDevPlaygroundHtml(platform, config, pluginConfigs));
  });

  app.get('/playground.bundle.js', (_: Request, res: Response) => {
    sendFile(res, resolve('react-cosmos-ui/dist/playground.bundle.js'));
  });

  app.get('/playground.bundle.js.map', (_: Request, res: Response) => {
    sendFile(res, resolve('react-cosmos-ui/dist/playground.bundle.js.map'));
  });

  app.get('/_cosmos.ico', (_: Request, res: Response) => {
    sendFile(res, getStaticPath('favicon.ico'));
  });

  // The Cosmos UI loads plugin UI scripts by their absolute paths, because
  // plugins can live outside rootDir. Only these scripts are served, never
  // other files the requested path might point to.
  const pluginScripts = new Map<string, string>();
  for (const { ui } of pluginConfigs) {
    if (ui) pluginScripts.set(normalizePluginScriptPath(ui), ui);
  }

  app.get(/^\/_plugin\/(.+\.js)$/, (req: Request, res: Response) => {
    const modulePath = req.params['0'];
    const scriptPath =
      modulePath && pluginScripts.get(normalizePluginScriptPath(modulePath));

    if (!scriptPath) {
      res.sendStatus(404);
      return;
    }

    sendFile(res, scriptPath);
  });

  return app;
}

function normalizePluginScriptPath(scriptPath: string) {
  // Plugin script paths are always absolute. The route drops the leading
  // slash of POSIX paths, and Windows paths don't have one (e.g. C:\foo\bar.js)
  return path.resolve(
    path.isAbsolute(scriptPath) ? scriptPath : `/${scriptPath}`
  );
}
