# Tech debt

## Pinned dependencies

In general we keep dependencies up to date. The following packages, however, need to be pinned to a specific version:

- `react-error-overlay@6.0.9` (a dependency of `react-cosmos-plugin-webpack`) because 6.0.10+ broke outside CRA's webpack-with-DefinePlugin setup ([CRA #11773](https://github.com/facebook/create-react-app/issues/11773), Cosmos symptom in [#1359](https://github.com/react-cosmos/react-cosmos/issues/1359)). The regression — an unguarded `process.env.NODE_ENV` reference in the bundle — is still open as [CRA #12064](https://github.com/facebook/create-react-app/issues/12064); 6.1.0 (Feb 2025) is just a republish, no code fix. The pin is low-cost: the package has zero runtime dependencies and ships a single ~360KB bundled file. The realistic exit is replacing it altogether — kept for now because it provides a tasteful default error overlay with click-to-open-in-editor, and only burdens the webpack plugin, not Cosmos itself.

## Code improvements

- Enabling `noUncheckedIndexedAccess` in TypeScript would improve the overall quality of all Cosmos packages. Some research is required to learn common ways of handling mapping and reducing arrays, where TypeScript can't infer that a mapped key isn't undefined. I don't want to add unnecessary checks either because it decreases code conciseness.

## Backward compatibility

- `createRendererUrl` and `createWebRendererUrl` (in `react-cosmos-core`) and `useDomRendererConnect` (in `react-cosmos-dom`) still accept the positional arguments they had before 7.5. Cosmos packages up to 7.4 depend on each other with caret ranges, so an older `react-cosmos` or `react-cosmos-next` can be installed next to a newer `react-cosmos-core` or `react-cosmos-dom` just by regenerating a lockfile. Starting with 7.5 packages depend on exact versions of each other, but the old ranges match any 7.x version, so the deprecated signatures can only be removed in 8.0.

## Patching older versions

Once `main` moves on to a new minor or major, a fix for the previous version can't be released. `lerna.json` only allows publishing from `main`, the canary workflow only runs on `main`, and a release from another branch would also take over the `latest` tag on npm. Publishing from a maintenance branch needs all three addressed, which we'll do when the need comes up.

## NPM optionalDependencies

When [migrating from Yarn 1.x to NPM latest](https://github.com/react-cosmos/react-cosmos/pull/1622) some platform-specific optional dependencies had to be added [here](https://github.com/react-cosmos/react-cosmos/blob/0703606691ec4d8c620e72bb25153a951c45a561/examples/vite/package.json#L26-L29) and [here](https://github.com/react-cosmos/react-cosmos/blob/0703606691ec4d8c620e72bb25153a951c45a561/docs/package.json#L23-L25) in order for GitHub Actions to work across Linux & Windows with the versioned `package-lock.json`. This doesn't affect users as those optional dependencies aren't added to any of the published packages. It's just a minor nuisance. The NPM issue is tracked [here](https://github.com/npm/cli/issues/4828). Vite discussion [here](https://github.com/vitejs/vite/discussions/15532#discussioncomment-8141236).

## Proxied sockets after a Vite restart

When the Vite renderer is served by the Cosmos server (the default), WebSockets proxied by the Vite config (`server.proxy` with `ws: true`) break after Vite restarts, which it does when its config file changes. The proxied socket opens and then fails with `Invalid WebSocket frame`, until Cosmos is restarted. Hot reloading and HTTP proxying aren't affected, and neither is a renderer with [its own port](/docs/getting-started/vite.md#separate-renderer-port).

<details>
  <summary>Cause and possible fixes</summary>

Vite adds an `upgrade` listener for proxied sockets to the server it's attached to (`middlewareMode.server`) and never removes it, so every restart leaves one more listener answering the same sockets. Vite's own server is replaced on restart, which is why this only shows up when Vite is attached to another server. It could be fixed in Vite, or worked around by giving Vite a server that tracks the listeners added to it and removing them when Vite creates its server again.

</details>
