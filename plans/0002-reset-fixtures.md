# Reset fixtures when they're selected again

Selecting the open fixture again in the Cosmos UI resets it, except in Next.js, where nothing happened in development and production. Static exports already reset it. This plan explains why, and how [#1835](https://github.com/react-cosmos/react-cosmos/pull/1835) fixed it. It was written after the exploration, to keep what we learned about how a fixture selection moves through each renderer.

## Problem

**The selection** is three values: the fixture ID, `renderKey` and `initialFixtureState`. The ID and the render key make up the React `key` of a fixture, so a new render key resets inputs (`useFixtureInput`) and component state. The initial state has the global state that the UI sends with a selection: values that a UI plugin sets for every fixture. For example, the [dark mode plugin](https://www.npmjs.com/package/react-cosmos-dark-mode) uses it to keep dark mode on when switching fixtures.

In Vite, Webpack and React Native, all three were state in `StatefulRendererProvider`, and every selection changed the render key.

In Next.js, they came from the server. Selecting a fixture navigates to its page, and the server reads the ID from the URL. It can't tell that the same fixture was selected again, so the render key was always 0. The URL stayed the same too, so nothing mounted again.

### Why Next.js is different

Every renderer has a part that talks to the UI, `RendererProvider` and `RendererSync`, and a part that loads the selected fixture, the fixture loader. What differs is where the loader runs, and so how it finds out which fixture is selected.

- **In Vite, Webpack and React Native, the client renderers, both parts run on the client.** The fixture ID is React state. When the UI selects a fixture, the state changes and the loader renders again with the new ID.
- **In Next.js, the loader runs on the server.** It can't read client state or context, even though the provider is above it in the component tree. The client can only ask for another page, so the page URL holds the fixture ID. The server reads it, loads the fixture, and passes the ID back to the provider as a prop.

So in the client renderers the provider decides and the loader follows. In Next.js the URL decides, and both follow.

```mermaid
flowchart LR
  subgraph CL["Vite, Webpack, React Native"]
    U1["Cosmos UI"] -- selects --> R1["Renderer provider<br/>ID as state"] -- "ID in the context" --> L1["Fixture loader"]
  end
  subgraph NX["Next.js"]
    U2["Cosmos UI"] -- selects --> R2["Renderer provider<br/>on the client"] -- navigates --> P2["Page URL<br/>holds the ID"] --> L2["Fixture loader<br/>on the server"]
    P2 -- "ID as a prop" --> R2
  end
```

## Solution

Which fixture is selected and resetting it are separate things. Only the first one differs between renderers.

- **Each renderer owns the ID.** It's state in the client renderers and the page URL in Next.js.
- **`RendererProvider` owns the render key and the initial state,** for all renderers. It changes the key when the same fixture is selected again.
- **`FixtureProvider` uses the render key.** The React `key` was in `FixtureModule`, which is a server component in Next.js and can't read `RendererContext`.

Red owns a part of the selection:

```mermaid
flowchart TD
  A1["NextFixtureLoader<br/>ID from the URL"]:::sets --> A2["NextRendererProvider"]:::browser --> R["RendererProvider<br/>renderKey and initial state"]:::sets
  B1["DomFixtureLoader"]:::browser --> B2["DomRendererProvider"]:::browser --> B3["StatefulRendererProvider<br/>ID as state"]:::sets --> R
  classDef browser fill:#dbeafe,stroke:#3b82f6,color:#111
  classDef sets fill:#fecaca,stroke:#dc2626,stroke-width:3px,color:#111
```

`StatefulRendererProvider` is for renderers where the selected fixture is state. It's used by `DomRendererProvider` (Vite and Webpack), `NativeRendererProvider` and the renderer test helper.

**Only the same fixture gets a new render key.** In Next.js, the open fixture stays on screen while the page of another one loads, and a new key would visibly reset it. Another fixture starts fresh anyway, because its ID is part of the React `key`.

## Component trees

Blue is a client component and gray is a server component. **Red owns the selection or a part of it**, and **green uses it** as the React `key`. The large boxes are contexts: everything inside is below the provider. Dotted arrows show how the selection, or only the ID, gets down.

### Next.js, before

The ID comes from the URL, and the other two values are always the same.

```mermaid
flowchart TD
  NFL["NextFixtureLoader<br/>ID from the URL<br/>renderKey: 0, initial state: empty"]:::sets
  NRP["NextRendererProvider<br/>navigates"]:::browser
  RP["RendererProvider"]:::browser
  NFL --> NRP --> RP --> FL
  subgraph RC["RendererContext"]
    FL["ServerFixtureLoader<br/>gets the selection as a prop"]:::server
    FLC["FixtureLoaderConnect<br/>checks that the fixture exists"]:::server
    RS["RendererSync<br/>talks to the UI"]:::browser
    ML["AsyncModuleLoader<br/>loads the fixture module"]:::server
    FM["FixtureModule<br/>picks the export<br/>key = ID + renderKey"]:::uses
    FP["FixtureProvider<br/>holds fixture state"]:::browser
    FL --> FLC --> RS --> ML --> FM --> FP --> DF
    subgraph FC["FixtureContext"]
      DF["DecoratedFixture"]:::server
    end
  end
  NFL -. "selection as a prop" .-> FL
  FL -. "selection as props" .-> FM
  classDef browser fill:#dbeafe,stroke:#3b82f6,color:#111
  classDef server fill:#e5e7eb,stroke:#6b7280,color:#111
  classDef sets fill:#fecaca,stroke:#dc2626,stroke-width:3px,color:#111
  classDef uses fill:#bbf7d0,stroke:#16a34a,stroke-width:3px,color:#111
```

### Next.js, after

```mermaid
flowchart TD
  NFL["NextFixtureLoader<br/>owns the ID, from the URL"]:::sets
  NRP["NextRendererProvider<br/>navigates"]:::browser
  RP["RendererProvider<br/>owns renderKey and initial state"]:::sets
  NFL --> NRP --> RP --> FL
  subgraph RC["RendererContext"]
    FL["ServerFixtureLoader<br/>gets the ID as a prop"]:::server
    FLC["FixtureLoaderConnect<br/>checks that the fixture exists"]:::server
    RS["RendererSync<br/>talks to the UI"]:::browser
    ML["AsyncModuleLoader<br/>loads the fixture module"]:::server
    FM["FixtureModule<br/>picks the export"]:::server
    FP["FixtureProvider<br/>key = ID + renderKey"]:::uses
    FSP["FixtureStateProvider<br/>holds fixture state"]:::browser
    FL --> FLC --> RS --> ML --> FM --> FP --> FSP --> DF
    subgraph FC["FixtureContext"]
      DF["DecoratedFixture"]:::server
    end
  end
  NFL -. "ID as a prop" .-> FL
  RP -. "selection in the context" .-> FP
  classDef browser fill:#dbeafe,stroke:#3b82f6,color:#111
  classDef server fill:#e5e7eb,stroke:#6b7280,color:#111
  classDef sets fill:#fecaca,stroke:#dc2626,stroke-width:3px,color:#111
  classDef uses fill:#bbf7d0,stroke:#16a34a,stroke-width:3px,color:#111
```

### Vite, Webpack and React Native, before

```mermaid
flowchart TD
  DFL["DomFixtureLoader or<br/>NativeFixtureLoader"]:::browser
  DRP["DomRendererProvider or<br/>NativeRendererProvider"]:::browser
  SRP["StatefulRendererProvider<br/>state: ID, renderKey, initial state"]:::sets
  RP["RendererProvider"]:::browser
  DFL --> DRP --> SRP --> RP --> FL
  subgraph RC["RendererContext"]
    FL["ClientFixtureLoader<br/>reads the selection"]:::browser
    FLC["FixtureLoaderConnect<br/>checks that the fixture exists"]:::browser
    RS["RendererSync<br/>talks to the UI"]:::browser
    ML["StaticModuleLoader or<br/>LazyModuleLoader<br/>loads the fixture module"]:::browser
    FM["FixtureModule<br/>picks the export<br/>key = ID + renderKey"]:::uses
    FP["FixtureProvider<br/>holds fixture state"]:::browser
    FL --> FLC --> RS --> ML --> FM --> FP --> DF
    subgraph FC["FixtureContext"]
      DF["DecoratedFixture"]:::browser
    end
  end
  RP -. "selection in the context" .-> FL
  FL -. "selection as props" .-> FM
  classDef browser fill:#dbeafe,stroke:#3b82f6,color:#111
  classDef server fill:#e5e7eb,stroke:#6b7280,color:#111
  classDef sets fill:#fecaca,stroke:#dc2626,stroke-width:3px,color:#111
  classDef uses fill:#bbf7d0,stroke:#16a34a,stroke-width:3px,color:#111
```

### Vite, Webpack and React Native, after

```mermaid
flowchart TD
  DFL["DomFixtureLoader or<br/>NativeFixtureLoader"]:::browser
  DRP["DomRendererProvider or<br/>NativeRendererProvider"]:::browser
  SRP["StatefulRendererProvider<br/>owns the ID, as state"]:::sets
  RP["RendererProvider<br/>owns renderKey and initial state"]:::sets
  DFL --> DRP --> SRP --> RP --> FL
  subgraph RC["RendererContext"]
    FL["ClientFixtureLoader<br/>reads the ID"]:::browser
    FLC["FixtureLoaderConnect<br/>checks that the fixture exists"]:::browser
    RS["RendererSync<br/>talks to the UI"]:::browser
    ML["StaticModuleLoader or<br/>LazyModuleLoader<br/>loads the fixture module"]:::browser
    FM["FixtureModule<br/>picks the export"]:::browser
    FP["FixtureProvider<br/>key = ID + renderKey"]:::uses
    FSP["FixtureStateProvider<br/>holds fixture state"]:::browser
    FL --> FLC --> RS --> ML --> FM --> FP --> FSP --> DF
    subgraph FC["FixtureContext"]
      DF["DecoratedFixture"]:::browser
    end
  end
  RP -. "selection in the context" .-> FL
  RP -. "selection in the context" .-> FP
  classDef browser fill:#dbeafe,stroke:#3b82f6,color:#111
  classDef server fill:#e5e7eb,stroke:#6b7280,color:#111
  classDef sets fill:#fecaca,stroke:#dc2626,stroke-width:3px,color:#111
  classDef uses fill:#bbf7d0,stroke:#16a34a,stroke-width:3px,color:#111
```

## Selecting the same fixture again in Next.js

In this section, orange is what changed. Messages from the UI arrive through `RendererSync`, which is left out.

### Before

```mermaid
sequenceDiagram
  autonumber
  participant UI as Cosmos UI
  participant RP as NextRendererProvider
  participant FP as FixtureProvider
  participant S as Server
  UI->>RP: selectFixture (ID, global state)
  Note over RP: Ignores the global state
  RP->>S: router.replace, same URL
  S-->>FP: New output, same key
  Note over FP: Nothing resets
```

### After

```mermaid
sequenceDiagram
  autonumber
  participant UI as Cosmos UI
  participant RP as RendererProvider
  participant NRP as NextRendererProvider
  participant FP as FixtureProvider
  participant S as Server
  UI->>RP: selectFixture (ID, global state)
  rect rgb(255, 237, 213)
    Note over RP: Same ID as the open fixture?
    RP->>FP: renderKey + 1, global state
    Note over FP: New key, so inputs and<br/>component state reset.<br/>Global state stays.
  end
  RP->>NRP: selectFixture (ID)
  NRP->>S: router.replace, same URL
  S-->>FP: New output, same key as in step 2
```

Between steps 2 and 5, the fixture is already reset but still shows the previous server output.

### Same or different fixture

```mermaid
flowchart LR
  A["selectFixture<br/>ID, global state"]:::browser --> B{"Same ID<br/>as the page?"}:::changed
  B -- Yes --> C["renderKey + 1<br/>keep the global state"]:::changed --> D["router.replace"]:::browser
  B -- No --> D
  D -- "Same page" --> E["New server output,<br/>the fixture was already reset"]:::browser
  D -- "Another page" --> F["The whole renderer mounts again,<br/>the UI sends the global state again"]:::browser
  classDef browser fill:#dbeafe,stroke:#3b82f6,color:#111
  classDef changed fill:#ffedd5,stroke:#f97316,stroke-width:3px,color:#111
```

With a slow fixture, the global state can arrive before the new page is ready to receive it. This and other problems with global state are in [Fixture state sync](0004-fixture-state-sync.md).

## Alternatives

| Alternative                                                                                                  | Why not                                                                                                           |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Reset only in `NextRendererProvider` ([#1833](https://github.com/react-cosmos/react-cosmos/pull/1833))       | Smaller, but the rule for resetting is in two places, and the server still passes a render key that means nothing |
| A `useSelectedFixture` hook in both `StatefulRendererProvider` and `NextRendererProvider`                    | Next.js gets state for a fixture ID that it doesn't use, because the URL already has it                           |
| A new render key for every selection                                                                         | In Next.js, the open fixture resets while another one loads                                                       |
| Reset in the same React transition as the navigation, so the new server output shows up at the same time     | Inputs changed while waiting for the server are lost                                                              |
| Put the renderer in a Next.js layout above the fixture pages, so it stays connected when the fixture changes | Not tested. Closer to the client renderers, but users would have to add a layout file                             |
