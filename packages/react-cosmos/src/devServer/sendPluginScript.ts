import path from 'node:path';
import type { Response } from 'express';
import type { CosmosPluginConfig } from 'react-cosmos-core';
import { sendFile } from '../shared/sendFile.js';

// Plugins can live outside rootDir, so the Cosmos UI requests their scripts by
// absolute path. Only these scripts are served.
export function sendPluginScript(
  res: Response,
  pluginConfigs: CosmosPluginConfig[],
  scriptPath: string
) {
  // The route drops the leading slash of POSIX paths. Windows paths start with
  // a drive letter (e.g. C:\foo\bar.js), so the '/' is ignored for them.
  const reqPath = path.resolve('/', scriptPath);
  const uiPath = pluginConfigs
    .map(({ ui }) => ui)
    .find(ui => ui && path.resolve(ui) === reqPath);

  if (!uiPath) {
    res.sendStatus(404);
    return;
  }

  sendFile(res, uiPath);
}
