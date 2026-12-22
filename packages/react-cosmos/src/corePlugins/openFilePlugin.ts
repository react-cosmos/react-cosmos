import fs from 'fs';
import path from 'path';
import launchEditor from '@skidding/launch-editor';
import type { NextFunction, Request, Response } from 'express';
import express from 'express';
import type { CosmosConfig } from '../cosmosConfig/types.js';
import type { CosmosServerPlugin } from '../cosmosPlugin/types.js';
import { isSameMachineRequest } from '../shared/sameMachineRequest.js';

const noEditorMessage =
  'Failed to open file in code editor. Is it running? ' +
  'Otherwise set LAUNCH_EDITOR to its command (e.g. code) when starting Cosmos.';

type OpenFileArgs = { filePath: string; line: number; column: number };

export const openFilePlugin: CosmosServerPlugin = {
  name: 'openFile',

  devServer({ config, app }) {
    const projectDirs = getProjectDirs(config);

    // Requests are checked before their body is parsed, so that other devices
    // can't get any further than a 403
    function checkSameMachine(req: Request, res: Response, next: NextFunction) {
      if (isSameMachineRequest(req, config)) {
        next();
      } else {
        res.status(403).send('Files can only be opened from this machine');
      }
    }

    app.post('/_open', checkSameMachine, express.json(), (req, res) => {
      const args = parseOpenFileArgs(req.body);
      if (!args) {
        res.status(400).send('File path missing');
        return;
      }

      const { filePath, line, column } = args;
      const absFilePath = resolveFilePath(config.rootDir, filePath);
      // Pages on this machine that frame the Cosmos UI can trick the user
      // into opening a file, so only project files can be opened
      if (!projectDirs.some(dir => isInsideDir(absFilePath, dir))) {
        res.status(403).send('Only project files can be opened');
        return;
      }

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
        () => {
          // Logged as well, because the webpack error overlay doesn't show
          // the response
          console.log(`[Cosmos] ${noEditorMessage}`);
          res.status(500).send(noEditorMessage);
        }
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

// The project includes the Cosmos root dir, the working dir, and the repo
// that contains them, so that files in other packages of a monorepo can be
// opened from error overlays
function getProjectDirs({ rootDir }: CosmosConfig) {
  const dirs = [rootDir, process.cwd()];
  const repoDir = findRepoDir(rootDir);
  return repoDir ? [...dirs, repoDir] : dirs;
}

function findRepoDir(dir: string): string | null {
  if (fs.existsSync(path.join(dir, '.git'))) return dir;

  const parentDir = path.dirname(dir);
  return parentDir === dir ? null : findRepoDir(parentDir);
}

function isInsideDir(filePath: string, dir: string) {
  const relPath = path.relative(dir, filePath);
  return (
    relPath !== '..' &&
    !relPath.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relPath)
  );
}

function resolveFilePath(rootDir: string, filePath: string) {
  // This heuristic is needed because the open file endpoint is used for
  // multiple applications, which provide different file path types:
  // 1. Open fixture source button: Sends path relative to Cosmos rootDir
  // 2. react-error-overlay runtime error: Sends absolute path
  // 3. react-error-overlay compile error: Sends path relative to CWD
  if (path.isAbsolute(filePath)) {
    // Resolves segments like .. so that the path can be checked
    return path.resolve(filePath);
  }

  const cosmosRelPath = path.join(rootDir, filePath);
  const cwdRelPath = path.join(process.cwd(), filePath);
  return fs.existsSync(cosmosRelPath) ? cosmosRelPath : cwdRelPath;
}
