import fs from 'fs';
import path from 'path';
import launchEditor from '@skidding/launch-editor';
import type { Request, Response } from 'express';
import express from 'express';
import type { CosmosServerPlugin } from '../cosmosPlugin/types.js';
import { isSameMachineRequest } from '../shared/sameMachineRequest.js';

type OpenFileArgs = { filePath: string; line: number; column: number };

export const openFilePlugin: CosmosServerPlugin = {
  name: 'openFile',

  devServer({ config, app }) {
    // A POST with a JSON body can't be sent by other websites, because
    // browsers require a CORS preflight for it, which the server doesn't grant
    app.post('/_open', express.json(), (req: Request, res: Response) => {
      if (!isSameMachineRequest(req, config)) {
        res.status(403).send('Files can only be opened from this machine');
        return;
      }

      const args = parseOpenFileArgs(req.body);
      if (!args) {
        res.status(400).send('File path missing');
        return;
      }

      const { filePath, line, column } = args;
      const absFilePath = resolveFilePath(config.rootDir, filePath);
      if (!fs.existsSync(absFilePath)) {
        res.status(404).send(`File not found at path: ${absFilePath}`);
        return;
      }

      // Files are only opened in a code editor, never with the default app
      // for their type, which could run them
      new Promise<void>((resolve, reject) => {
        const file = `${absFilePath}:${line}:${column}`;
        launchEditor(file, (fileName, errorMsg) => reject(errorMsg));
        // If launchEditor doesn't report error within 500ms we assume it worked
        setTimeout(resolve, 500);
      }).then(
        () => res.send(),
        () => res.status(500).send('Failed to open file in code editor')
      );
    });
  },
};

function parseOpenFileArgs(body: unknown): OpenFileArgs | null {
  if (typeof body !== 'object' || body === null) return null;

  const { filePath, line, column } = body as Record<string, unknown>;
  if (typeof filePath !== 'string' || !filePath) return null;

  return {
    filePath,
    line: isPositiveInteger(line) ? line : 1,
    column: isPositiveInteger(column) ? column : 1,
  };
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0;
}

function resolveFilePath(rootDir: string, filePath: string) {
  // This heuristic is needed because the open file endpoint is used for
  // multiple applications, which provide different file path types:
  // 1. Open fixture source button: Sends path relative to Cosmos rootDir
  // 2. react-error-overlay runtime error: Sends absolute path
  // 3. react-error-overlay compile error: Sends path relative to CWD
  if (path.isAbsolute(filePath)) {
    return filePath;
  }

  const cosmosRelPath = path.join(rootDir, filePath);
  const cwdRelPath = path.join(process.cwd(), filePath);
  return fs.existsSync(cosmosRelPath) ? cosmosRelPath : cwdRelPath;
}
