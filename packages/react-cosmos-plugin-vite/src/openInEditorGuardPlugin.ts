import type { CosmosConfig } from 'react-cosmos';
import { isSameMachineRequest } from 'react-cosmos';
import type { Plugin } from 'vite';

// Vite opens files in the code editor at /__open-in-editor?file=..., which its
// error overlay links to. Vite only checks the Host header, so any website
// could open files with an image request, and so could other devices on the
// network. Cosmos serves Vite to the network, so it applies the same checks
// as its own endpoint for opening files.
export function openInEditorGuardPlugin(config: CosmosConfig): Plugin {
  return {
    name: 'react-cosmos-open-in-editor-guard',

    // Middlewares added here run before Vite's own
    configureServer(server) {
      server.middlewares.use('/__open-in-editor', (req, res, next) => {
        if (isSameMachineRequest(req, config)) {
          next();
        } else {
          res.statusCode = 403;
          res.end('Files can only be opened from this machine');
        }
      });
    },
  };
}
