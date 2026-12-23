import { openFileGuard } from 'react-cosmos';
import type { Plugin } from 'vite';

// Vite opens files in the code editor at /__open-in-editor?file=..., which its
// error overlay links to. Vite only checks the Host header, so any website
// could open files with an image request.
export function openInEditorGuardPlugin(): Plugin {
  return {
    name: 'react-cosmos-open-in-editor-guard',

    // Middlewares added here run before Vite's own, and before Vite removes
    // the base path from URLs (e.g. /cosmos/__open-in-editor)
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.toLowerCase().includes('/__open-in-editor')) {
          openFileGuard(req, res, next);
        } else {
          next();
        }
      });
    },
  };
}
