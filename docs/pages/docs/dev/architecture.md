# Architecture

React Cosmos is made out of three main parts: The Server, the Renderer and the UI.

```mermaid
flowchart RL
  subgraph UA [User App]
    R(Cosmos Renderer)
  end

  S(Cosmos Server) --> UI(Cosmos UI)
  UI --> S
  UI --> R
  R --> UI
```

## Cosmos Server

The Cosmos Server is a Node.js app that enables CLI commands for starting the dev server and creating static exports. Its key responsibilities include:

- Reading the Cosmos config (or creating a default one).
- Detecting the user's fixture and decorator module paths.
- Provisioning the Cosmos UI based on user data and serving it.
- Running [Server Plugins](/docs/plugins/server-plugins.md).

Server Plugins are responsible for:

- Wiring up the Cosmos Renderer within the user's toolkit (Vite, Webpack, Metro, etc.)
- Any other functionality that requires a Node.js environment, like accessing the file system and exchanging messages with the Cosmos UI.

## Cosmos UI

The Cosmos UI is a React app that enables users to browse and interact with their fixtures. Its key responsibilities include:

- Allowing users to browse and search through fixtures.
- Connecting with one or more Renderers—through postMessage or WebSocket, and synchronizing the selected fixture and fixture state.
- Running [UI Plugins](/docs/plugins/ui-plugins.md).

UI Plugins are responsible for:

- Useful features that benefits the developer experience, like adding interactive controls for component props and state, previewing components inside responsive viewports, or opening the selected fixture inside the user's default editor.

## Cosmos Renderer

The Cosmos Renderer is a versatile React wrapper that can run in the browser (iframe or new window), in React Native, and even on the server when using React Server Components. Its purpose is to connect your codebase to the Cosmos UI. Its key responsibilities include:

- Connecting to a Cosmos UI through postMessage or WebSocket.
- Importing fixture and decorator modules. Revealing fixture names and reporting the complete fixture list to the Cosmos UI.
- Rendering fixtures on command.
- Synchronizing fixture state with the Cosmos UI (a two-way data flow).
- Providing the React Context needed for [Fixture Plugins](/docs/plugins/fixture-plugins.md).

### Primary Renderer

Several renderers can connect to the Cosmos UI, but only one of them is the primary renderer. This is the one inside the Cosmos UI or, when there is none, the first [Remote Renderer](/docs/user-interface.md#remote-renderer) that connects.

The Cosmos UI gets the fixture list and the fixture state from the primary renderer. It sends the fixture state to the other renderers, which mirror it if they have the same fixture open. Changes to fixture state that start in another renderer are ignored by the Cosmos UI.

### Independence From the Cosmos UI

A renderer never waits for the Cosmos UI. Any renderer URL can be opened on its own, for example to take [visual snapshots](/docs/node-api.md#fixtures).

In the browser, fixtures and their decorators are rendered inside an error boundary, below the components that talk to the Cosmos UI. This way the renderer stays connected when a fixture throws an error while rendering, and users can select another one.

### Fixture State

[Fixture state](/docs/plugins/fixture-plugins.md) is what the renderer and the Cosmos UI know about the open fixture, like the values of its inputs and props.

- **It's always sent as a whole.** Every message replaces the entire fixture state on the other side, so the sender has to know all of it.
- **It's temporary.** Selecting a fixture resets it, even if it's already open. Only state that a UI plugin sets for all fixtures is kept, like a dark mode setting. Reloading the Cosmos UI also resets the fixture, because it reloads the renderer inside it.

### Renderer Messages

Messages to and from the Renderer are split into Requests and Responses. The complete list of supported messages can be found [here](https://github.com/react-cosmos/react-cosmos/blob/main/packages/react-cosmos-core/src/renderer/rendererConnect.ts).

> While some requests might be organically followed by a corresponding response, they are asynchronous one-way messages and don't have a direct response as an HTTP call would.
