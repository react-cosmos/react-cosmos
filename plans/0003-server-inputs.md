# Server inputs

Fixture inputs for fixtures rendered on the server. [Part 1](#part-1-the-plan) is what we're building and in which order. [Part 2](#part-2-implementation-reference) describes how [#1814](https://github.com/react-cosmos/react-cosmos/pull/1814) does it.

# Part 1: The plan

## Problem

Fixture inputs (`useFixtureInput`, `useFixtureSelect`) are client state. A server component can't read them, so a fixture that needs an input for a database query has two bad options:

- Bridge the client state to the server with an effect and a cookie or URL change. This renders the client for nothing and keeps two copies in sync.
- Build controls inside the fixture that change the URL. The Cosmos UI doesn't know about them.

## API

| Side   | API                 | Purpose                                     |
| ------ | ------------------- | ------------------------------------------- |
| Server | `inputs` prop       | Declare inputs and get their values         |
| Client | `useServerInputs()` | Read the latest values and request new ones |

```tsx
export default async ({ inputs }: { inputs: FixtureInputs }) => {
  const year = inputs.number('year', { defaultValue: 2026 });
  const desc = inputs.boolean('desc', { defaultValue: false });
  return <Table rows={await query(year, desc)} />;
};
```

```tsx
'use client';
const [inputs, updateInputs] = useServerInputs<{ desc: boolean }>();
updateInputs({ desc: !inputs.desc });
```

It needs `readSearchParams: true` in `nextCosmosPage`. The [Next.js guide](../docs/pages/docs/getting-started/next.mdx) has all input types and options.

## Behavior

- **One panel.** Server inputs are in the existing Inputs panel, before the inputs of client components. Changing one renders the fixture again on the server and keeps its client state.
- **Resetting.** Selecting the same fixture again resets server inputs together with client inputs and component state, like in [Reset fixtures](0002-reset-fixtures.md). Only shared values are kept. Reloading the Cosmos UI resets everything.
- **Another fixture starts with its defaults.** With `shared: true`, a value carries over to the next fixtures that declare the same input, until it's changed.
- **Full screen links have the values of server inputs,** so a set of values can be bookmarked. The URL of the Cosmos UI only has the selected fixture.
- **Changing values quickly** makes one request at a time, at most every 300 ms. The last value is always rendered.
- **A fixture that fails keeps its inputs in the panel,** so the value that caused the error can be changed back.

**Which value wins.** For each input that a fixture declares:

1. The value in fixture state, if the input is there. It's the user's latest change, which the server may not have seen yet.
2. Otherwise, the value that the server rendered with, which comes from the renderer URL.
3. The default, if there's no value or it doesn't fit the declared input: a wrong type, outside the range, or an option that doesn't exist.

Only values that differ from their default are kept in the URL. An input that's at its default follows the fixture when the default changes.

## Limits

- Inputs have to be declared by the fixture function. Declaring them in a nested component of an async fixture throws an error that explains what to do.
- Inputs declared after `React.use` get their value, but don't show up in the panel. React has no official way to tell a suspended fixture from a failed one.
- `'use client'` fixtures don't receive `inputs`, because functions can't be passed to the client. They can use client inputs. `useServerInputs` returns no inputs in them, or in decorators.
- Without `readSearchParams`, which includes static exports, inputs always have their default value and aren't in the panel. A warning explains this in development.
- Changes made in a full screen window don't reach the Cosmos UI, and full screen links don't include client inputs. See [Fixture state sync](0004-fixture-state-sync.md).
- Two Cosmos UI tabs with the same fixture can overwrite each other's values in full screen windows.
- Values are in the URL, so a very long string can exceed the limit of the server.
- A URL value that doesn't fit makes the server render twice: once with the default, and again after the value is removed from the URL.
- When the limits or options of an input depend on another input, an outdated response can discard a newer change. Avoiding this would need to know which request each response belongs to.
- A shared value also reaches fixtures that declare the same input without `shared`. Preventing this would need a second query param, because the server only gets values.
- A shared value equal to the default of its fixture isn't carried over. The next fixture uses its own default.
- UI plugins that use `InputsActionSlot` get server and client inputs in one object, so they only see the client input when two have the same name.

**Not included:** a loading indicator for slow queries (the previous result stays on screen), and `shared`, dates and number ranges for client inputs.

## Slices

#1814 has everything and stays open as the reference. Each slice is a separate PR that is good to merge on its own.

| #   | Slice                      | What it does                                                                                                                                                                           | Status                                                                                                                                                                    |
| --- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Quick fixes                | Lazy fixtures don't render twice, and select options can be `readonly`                                                                                                                 | Merged: [#1830](https://github.com/react-cosmos/react-cosmos/pull/1830), [#1831](https://github.com/react-cosmos/react-cosmos/pull/1831)                                  |
| 2   | Error handling             | Fixture errors are caught while other updates are pending                                                                                                                              | Merged: [#1832](https://github.com/react-cosmos/react-cosmos/pull/1832)                                                                                                   |
| 3   | Reset when selecting again | The same reset for all renderers                                                                                                                                                       | Merged: [#1834](https://github.com/react-cosmos/react-cosmos/pull/1834), [#1835](https://github.com/react-cosmos/react-cosmos/pull/1835) ([plan](0002-reset-fixtures.md)) |
| 4   | **Core**                   | The client and server split as the first commit, then the `inputs` prop, shown in the panel and rendered again on the server. About 460 lines for the inputs, plus the split and tests | **Next**                                                                                                                                                                  |
| 5   | Follow-ups                 | One small PR each                                                                                                                                                                      |                                                                                                                                                                           |

**For each slice:**

1. Branch from `main` in a new worktree.
2. Agree on the design, then take what's needed from the `server-fixture-params` branch. It's a reference, not a template: improve on it, and leave out what the slice doesn't need.
3. Open a PR that's useful on its own, without the slices after it.
4. Once it's merged, merge `main` into `server-fixture-params`. Where they differ, `main` wins. Then update this plan.

### Slice 4: Core

Agree on the design of both parts before coding. They're one PR, because the split does little without the inputs, but the split is its own commit, so it can be reviewed separately.

#### First commit: the client and server split

**Goal.** Fixtures loaded on the client and on the server go through the same components, `FixtureModule` and `DecoratedFixture`. Some of what these do is only for one of the two, and server inputs would add much more of it. After this commit, the loaders decide how a fixture is rendered, and the shared components don't know that there is a server.

On `main`, the only such leftover is `fixtureProps`. `ServerFixtureLoader` passes it through both shared components to `createFixtureNode`, and the client never uses it.

**Reference.** In `packages/react-cosmos-renderer/src`:

| File                                                      | What to look at                                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `fixtureLoaders/ClientFixtureLoader.tsx`                  | Passes `renderFixture`, which returns `ClientFixture`                                                   |
| `fixtureLoaders/ServerFixtureLoader.tsx`                  | Passes `renderFixture`, which returns `ServerFixture`. Ignore `inputValues` and `ServerInputsDecorator` |
| `fixtureModule/FixtureModule.tsx`, `DecoratedFixture.tsx` | Pass `renderFixture` along instead of `fixtureProps`                                                    |
| `fixtureModule/ClientFixture.tsx`                         | `FixtureCapture` around the fixture                                                                     |
| `fixtureModule/ServerFixture.tsx`                         | The same, with `fixtureProps`. Ignore everything about inputs                                           |

**In:** the split, and `fixtureProps` out of the shared components. **Out:** anything about inputs, such as `serverInputs/`, `inputValues` and the decorator.

**What can't change:**

- What users see, and the public API. `createFixtureNode` and `decorateFixture` are exported.
- `FixtureCapture` stays directly around the fixture, inside all decorators, with the `root` ID. Saved props and class state depend on it.
- Client fixtures don't render again when the loader does. `DecoratedFixture` keeps its elements between renders, so what it receives has to stay the same. That's why `renderFixture` is defined outside of `ClientFixtureLoader`.
- `'use client'` fixtures, elements exported directly, named fixtures and `searchParams` keep working in Next.js.

**To decide before coding:**

- Is a `renderFixture` prop the clearest way? `FixtureModule` picks the export, so the loaders can't render the fixture before it. `FixtureLoaderConnect` already has a prop with this name, which gets a fixture ID, so another name may be clearer. [Alternatives](#the-split) are in part 2.
- Should each fixture component add its own `FixtureCapture`, or should it stay in `DecoratedFixture`? For server inputs, something has to go between the decorators and `FixtureCapture`.
- Are `ClientFixture` and `ServerFixture` the right names? They mean where the fixture is loaded. A `'use client'` fixture in Next.js is a `ServerFixture`.

**The split is done when:**

- `FixtureModule` and `DecoratedFixture` have nothing that's only for one loader. `createFixtureNode` keeps its `fixtureProps` argument, because it's public.
- The existing tests pass without changes, and the E2E tests pass with the Vite example, with and without lazy loading. `.github/workflows/test.yml` shows how to run them.
- A Next.js app works the same in production and dev. **No test on `main` covers the server loader,** so this is the main check of that side. Use the [Next.js test app](0004-fixture-state-sync.md#nextjs-test-app), and add a named fixture, an exported element and a fixture that reads `searchParams`. Consider one small test that `ServerFixtureLoader` passes `fixtureProps` to the fixture.

#### Then: the inputs

**Goal.** A server fixture can declare inputs with the `inputs` prop. They're in the panel, and changing one renders the fixture again on the server. Text, boolean, select and number inputs, all with existing controls. These parts look optional but aren't:

| Without                                                | What happens                                                                        |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Using defaults until the server responds to a reset    | The old values come back                                                            |
| One request at a time                                  | Changing a value and quickly changing it back leaves the fixture with the wrong one |
| Merging declared inputs with newer changes             | Endless requests, alternating between two values                                    |
| Requesting values from outside the other decorators    | A failed fixture can't recover                                                      |
| Adding the inputs again when fixture state is replaced | Inputs are sometimes missing from the panel with the dark mode plugin               |

**Changes outside of server inputs:**

- `inputValues` should be optional in `ServerFixtureLoader`, which is public. It's required on the reference branch.
- `ErrorCatch` ignores server inputs when it decides if a failed fixture should render again. Check if that's still needed since slice 2.
- **Breaking:** a server fixture that passes all its props to a client component fails, because `inputs` has functions. The migration guide has to say so.

**The core is done when** the [behavior](#behavior) above works in a Next.js app in production and dev, except for what's in the follow-ups, and each case in the table has been tried there. The Next.js guide and the migration guide cover what's in the PR, and nothing that isn't yet.

**Limits until the follow-ups:** a full screen window opens with the default values, until the next change. If a fixture fails when it loads, its inputs aren't in the panel. If it fails after a change, the value can be changed back.

### Slice 5: Follow-ups

In this order, all independent unless noted:

1. Values in the URL of full screen windows. Check if `FixtureProvider` has to keep the same state object, which was added against endless rendering in these windows, but couldn't be reproduced.
2. Inputs of fixtures that fail when they load
3. Number ranges, including typing numbers below the minimum
4. `useServerInputs`. Check if calling `updateInputs` on mount, right after a reset, brings back old values of the other inputs. This comes from reading the code and isn't confirmed.
5. The warning without `readSearchParams`
6. Dates, which need number ranges first
7. At most one request every 300 ms, if one at a time turns out not to be enough
8. Shared values, after fixture state sync, because both change the same code in the UI. `RendererProvider` has to pass the state sent with a selection to the `selectFixture` prop of the platform, as a second argument, because Next.js puts shared values in the URL. The Next.js guide also has to say that selecting the fixture again keeps them.

# Part 2: Implementation reference

This describes the `server-fixture-params` branch. Slices may do it differently.

## How it works

1. The fixture runs on the server and declares its inputs.
2. The renderer adds them to the fixture state, under `serverInputs`. They have the same shape as client inputs, which are under `inputs`.
3. The Cosmos UI shows both in the same panel. Changing one changes the fixture state, with the existing messages.
4. The renderer puts the values in its `inputs` query param, and Next.js renders the fixture again.

In the code, `declaredInputs` are the inputs from the last server render, and `inputValues` are only the values that differ from their defaults. `mergeServerInputs` in `react-cosmos-core` combines new declarations with values changed in the meantime.

| What                                 | Who owns it                                                        |
| ------------------------------------ | ------------------------------------------------------------------ |
| Current inputs, with their values    | Fixture state, in `FixtureProvider`                                |
| Values for the next server render    | The renderer URL                                                   |
| Values waiting for a request         | `useNextNavigation`                                                |
| Inputs from the last server render   | The server, which passes them to `ServerInputsSync` as a promise   |
| Shared values                        | `RendererCore` in the UI, which sends them with the next selection |
| Render key and initial fixture state | `RendererProvider`                                                 |

## Rendering a fixture

"Client" and "server" in component names mean **where fixture modules are loaded**, not whether a fixture has the `'use client'` directive. The server renderer loads both kinds.

Blue is only in the client renderers, green only in the server renderer, and gray is shared. A thick orange border means that it's not on `main`. [Fixture state sync](0004-fixture-state-sync.md#how-the-renderer-works) describes the rest of the renderer.

```mermaid
flowchart TB
  clientLoader[ClientFixtureLoader]:::client --> connect
  serverLoader[ServerFixtureLoader]:::server --> connect
  connect["FixtureLoaderConnect, RendererSync<br/>fixture list, selection"]:::shared

  connect --> clientModules["LazyModuleLoader<br/>or StaticModuleLoader"]:::client
  connect --> asyncModules[AsyncModuleLoader]:::server

  clientModules --> module
  asyncModules --> module
  module["FixtureModule<br/>picks the export"]:::shared
  module --> provider["FixtureProvider<br/>owns fixture state"]:::shared

  provider --> decorators["Decorators"]:::shared
  provider -.-> requester["ServerInputsRequester<br/>requests changed values"]:::server

  decorators --> clientRender["ClientFixture"]:::client
  clientRender --> clientCapture["FixtureCapture<br/>props and class state"]:::shared
  decorators --> serverRender["ServerFixture"]:::server
  serverRender --> sync["ServerInputsSync<br/>adds declared inputs to fixture state"]:::server
  sync --> serverCapture["FixtureCapture<br/>props, but not in async fixtures"]:::shared

  clientCapture --> clientFixture["User's fixture"]
  serverCapture --> run["FixtureWithInputs<br/>calls the fixture with inputs"]:::server
  run --> serverFixture["User's fixture"]

  classDef client fill:#dbeafe,stroke:#2563eb,color:#111
  classDef server fill:#dcfce7,stroke:#16a34a,color:#111
  classDef shared fill:#f3f4f6,stroke:#6b7280,color:#111
  classDef new stroke:#ea580c,stroke-width:4px
  class requester,clientRender,serverRender,sync,run new
```

- **`ServerInputsRequester` is outside all other decorators.** When a fixture fails, an error decorator removes everything inside it, and changing the value back still has to work. `ServerInputsDecorator`, the first global decorator, puts it there.
- **`ServerInputsSync` is inside them.** A decorator can hide the fixture, which then never runs and never declares its inputs.
- **`FixtureWithInputs` calls the fixture function itself,** to know when it's done declaring inputs. `'use client'` fixtures and fixtures that aren't functions skip it.

`FixtureCapture` finds less in the server renderer, also without server inputs. It never finds class state, because elements from the server only have a reference to their component. It finds nothing in async fixtures, because their elements arrive later.

### The split

`ClientFixtureLoader` and `ServerFixtureLoader` pass their own `renderFixture` to `FixtureModule`, like they do with `renderMessage`. **`FixtureModule` and `DecoratedFixture` don't know that there is a server.** Only `ServerFixtureLoader` and `ServerFixture` import from `serverInputs/`, apart from the public exports. This also keeps that code out of Vite and React Native renderers.

| Alternative                                     | Why not                                                        |
| ----------------------------------------------- | -------------------------------------------------------------- |
| A `type: 'client' \| 'server'` prop             | Shared components would still decide and pass everything down  |
| `ClientFixtureModule` and `ServerFixtureModule` | Duplicates picking the export and its options                  |
| Always rendering `ServerInputsRequester`        | It does nothing on the client, but would be in the shared path |

## Changing an input

```mermaid
sequenceDiagram
  autonumber
  participant UI as Cosmos UI
  participant FP as FixtureProvider
  participant NRP as NextRendererProvider
  participant S as Next.js server
  participant Sync as ServerInputsSync
  UI->>FP: New fixture state
  FP->>NRP: Changed inputs, through ServerInputsRequester
  Note over NRP: Waits for the previous request
  NRP->>S: New values in the query string
  Note over S: FixtureWithInputs runs<br/>the fixture with them
  S-->>Sync: New elements and declared inputs
  Sync->>FP: Declared inputs, but keeps newer changes
  FP->>UI: New fixture state, if the inputs changed
```

`useNextNavigation` is the part of `NextRendererProvider` that queues requests and navigates. It's passed down as `requestServerInputs` in `RendererContext`, which is missing when the renderer can't request other values.

When a client component changes an input with `useServerInputs`, it changes the fixture state directly, and the UI receives the new value right away. The hook reads the declared inputs from `DeclaredInputsContext`, because fixture state only has them after an effect.

## Selecting the same fixture again

1. The UI sends the selection with global state and shared values.
2. `RendererProvider` changes the render key and keeps that state as the initial fixture state. It also passes it to `NextRendererProvider`.
3. `NextRendererProvider` drops queued requests, and navigates to the URL of the fixture with only the shared values.
4. `FixtureProvider` mounts again, and everything inside it resets.
5. Until the server responds, the declared inputs still have the values from before. `ServerInputsSync` uses their defaults instead.

The fixture shows its previous output until the response arrives. Changes made in the meantime are kept.

## Decisions

**Inputs, not params.** The only difference between a server and a client input is who reads the value, which the code already shows. In the UI both are controls that change what a fixture renders. It also avoids confusion with the `params` of Next.js pages. They have separate keys in the fixture state, because two inputs with the same name would keep overwriting each other.

**Values live in fixture state, not in the URL of the Cosmos UI.**

|                             | Fixture state       | Cosmos UI URL         |
| --------------------------- | ------------------- | --------------------- |
| Reloading the UI            | Resets all inputs   | Keeps values          |
| UI links and Back           | Only the fixture    | Also the values       |
| Full screen links           | Include the values  | Include the values    |
| Changes made in full screen | Stay in that window | Also update the panel |
| Full screen without the UI  | Can change values   | Can't change values   |
| Messages                    | No new ones         | Three new ones        |

All inputs are in the same panel, so only some of them surviving a reload would be confusing. Keeping values after a reload is useful, but should be a separate feature for all inputs.

**Query string, not path.** Changing the query string keeps client state and even the same DOM nodes, while changing the path rebuilds the fixture. Paths would also need every combination of values at build time in static exports.

**Declared inside the fixture, not in `options`.** Options are per file, while inputs are per fixture. The cost is that inputs are only known after the fixture runs.

**Declared while the fixture runs, not before.** Something like `withInputs({ year: number(…) }, fixture)` would be simpler to implement, but the options of an input couldn't come from a query or depend on another input. The cost is that `FixtureWithInputs` has to call the fixture itself. This is safe because server components have no state. React only calls one again when it suspends with `React.use`, which declares the inputs again.

**An `inputs` prop, not an imported function.** An imported function would need request-scoped global state.

**One request at a time, at most every 300 ms.** Next.js doesn't cancel outdated requests, so changing an input quickly would run the fixture and its queries for every value. The first change is requested right away, and then only the latest values. The cost is that the last value starts later when a query is slow.

**One hook for reading and changing.** A hook that only changes inputs would leave the client with values from the last server render, and two quick clicks on a sort header would count as one.

**Sharing is opt-in.** The same name can mean different things, like "year" as a filter or as a start date.
