import type { CosmosConfig } from 'react-cosmos';
import { openFileGuard } from 'react-cosmos';
import type { Plugin } from 'vite';

// Vite opens files in the code editor at /__open-in-editor?file=..., which its
// error overlay links to. Vite only checks the Host header, so any website
// could open files with an image request.
export function openInEditorGuardPlugin(config: CosmosConfig): Plugin {
  return {
    name: 'react-cosmos-open-in-editor-guard',

    // Middlewares added here run before Vite's own, and before Vite removes
    // the base path from URLs (e.g. /cosmos/__open-in-editor)
    configureServer(server) {
      const guard = openFileGuard(config);
      server.middlewares.use((req, res, next) => {
        if (req.url?.toLowerCase().includes('/__open-in-editor')) {
          guard(req, res, next);
        } else {
          next();
        }
      });
    },
  };
}
