# Server inputs

Fixture inputs for fixtures rendered on the server. See the
[Next.js guide](../docs/pages/docs/getting-started/next.mdx) for how to use them.

## Problem

Fixture inputs (`useFixtureInput`, `useFixtureSelect`) are client state. A server
component can't read them, so a fixture that needs an input for a database query
has two bad options:

- Bridge the client state to the server with an effect and a cookie or URL
  change. This renders the client for nothing and keeps two copies in sync.
- Build controls inside the fixture that change the URL. The playground doesn't
  know about them.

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

## Slices

**Draft, subject to change.** [#1814](https://github.com/react-cosmos/react-cosmos/pull/1814)
has everything and stays open as the reference. Each slice is a separate PR extracted from
it, and is good to merge on its own.

| #   | Slice                      | What it does                                                                                                                                                                                                | Status                                                          |
| --- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 1   | Quick fixes                | [#1830](https://github.com/react-cosmos/react-cosmos/pull/1830) stops lazy fixtures from rendering twice, [#1831](https://github.com/react-cosmos/react-cosmos/pull/1831) accepts `readonly` select options | Merged                                                          |
| 2   | Error handling             | `ErrorCatch` handles errors in a way React can't skip                                                                                                                                                       | [#1832](https://github.com/react-cosmos/react-cosmos/pull/1832) |
| 3   | Reset when selecting again | Clicking on the selected fixture resets it in Next.js too, with one render key for both renderers                                                                                                           | [#1833](https://github.com/react-cosmos/react-cosmos/pull/1833) |
| 4   | Client and server split    | `ClientFixture` and `ServerFixture`, chosen by the loaders. About 60 lines, nothing changes for users                                                                                                       |                                                                 |
| 5   | **Core**                   | The `inputs` prop, shown in the panel and rendered again on the server. About 460 lines, plus tests                                                                                                         |                                                                 |
| 6   | Follow-ups                 | See below, one PR each                                                                                                                                                                                      |                                                                 |

**Error handling comes early because this branch has a regression.** With the dark mode plugin, a
fixture that fails when it loads usually replaces the whole page with a Next.js error: 18 of 20
times, and never on `main`. Adding `getDerivedStateFromError` to `ErrorCatch` fixes it, and
replaces its exception for server inputs.

**The reset comes before the split** because it doesn't need it, and it's useful without server
inputs. It also leaves one less difference between the two renderers.

### Core

Text, boolean, select and number inputs, all with existing controls. These parts look optional but
aren't:

| Without                                                | What happens                                                                        |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Waiting for the server when resetting                  | The old values come back                                                            |
| One request at a time                                  | Changing a value and quickly changing it back leaves the fixture with the wrong one |
| Merging declared inputs with newer changes             | Endless requests, alternating between two values                                    |
| Requesting values from outside the other decorators    | A failed fixture can't recover                                                      |
| Adding the inputs again when fixture state is replaced | Inputs are sometimes missing from the panel with the dark mode plugin               |

Limits of the core, until the follow-ups:

- A full screen window opens with the default values, until the next change. Client inputs have
  the same problem today.
- If a fixture fails when it loads, its inputs aren't in the panel. If it fails after a change, the
  value can be changed back.

It also has one breaking change: fixtures that pass all their props to a client component fail,
because `inputs` has functions.

### Follow-ups

In this order, all independent unless noted:

1. Values in the URL of full screen windows
2. Inputs of fixtures that fail when they load
3. Number ranges, including typing numbers below the minimum
4. `useServerInputs`
5. The warning without `readSearchParams`
6. Dates, which need number ranges first
7. At most one request every 300 ms, if one at a time turns out not to be enough
8. Shared values, after fixture state sync, because both change the same code in the UI

`FixtureProvider` keeping the same state object is left out. It was added against endless rendering
in full screen windows, which couldn't be reproduced without it. Check again with the first
follow-up.

## How it works

1. The fixture runs on the server and declares its inputs.
2. The renderer adds them to the fixture state, under `serverInputs`. They have the
   same shape as client inputs, which are under `inputs`.
3. The playground shows both in the same panel, server inputs first. Changing one
   changes the fixture state.
4. The renderer puts the values in its `inputs` query param, and Next.js renders the
   fixture again.

This uses the existing fixture state messages. In the code, `declaredInputs` are the
inputs from the last server render, and `inputValues` are only the values that
differ from their defaults.

`mergeServerInputs` combines new declarations with values changed in the meantime.
Values that don't fit fall back to the default. This covers values from another
fixture, URLs edited by hand and options that no longer exist.

Inputs stay in the panel when the fixture fails, so a value that caused the error can
be changed back.

## Architecture

[Fixture state sync](fixture-state-sync.md#how-the-renderer-works) describes the whole
renderer. This section only covers how server inputs extend it.

"Client" and "server" in component names mean **where fixture modules are loaded**, not
whether a fixture has the `'use client'` directive. The server renderer loads both kinds.

The comparisons with `main` are here to help with the review, and will be removed once
everything is merged.

### Rendering a fixture on `main`

Blue is only in the client renderer, green only in the server renderer, and gray is shared.
The two only split to load a fixture's modules.

```mermaid
flowchart TB
  clientLoader[ClientFixtureLoader]:::client --> connect
  serverLoader[ServerFixtureLoader]:::server --> connect
  connect["FixtureLoaderConnect, RendererSync<br/>connection, fixture list, selection"]:::shared

  connect --> clientModules["LazyModuleLoader<br/>or StaticModuleLoader"]:::client
  connect --> asyncModules[AsyncModuleLoader]:::server

  clientModules --> module
  asyncModules --> module
  module["FixtureModule<br/>picks the export"]:::shared
  module --> provider["FixtureProvider<br/>owns fixture state"]:::shared
  provider --> decorators["Decorators"]:::shared
  decorators --> capture["FixtureCapture<br/>props and class state"]:::shared
  capture --> fixture["User's fixture"]

  classDef client fill:#dbeafe,stroke:#2563eb,color:#111
  classDef server fill:#dcfce7,stroke:#16a34a,color:#111
  classDef shared fill:#f3f4f6,stroke:#6b7280,color:#111
```

### Rendering a fixture with server inputs

The two renderers now also split at the end, to render the fixture itself. Everything with
a thick orange border is new.

```mermaid
flowchart TB
  clientLoader[ClientFixtureLoader]:::client --> connect
  serverLoader[ServerFixtureLoader]:::server --> connect
  connect["FixtureLoaderConnect, RendererSync<br/>connection, fixture list, selection"]:::shared

  connect --> clientModules["LazyModuleLoader<br/>or StaticModuleLoader"]:::client
  connect --> reset["ResetOnSelect<br/>resets a fixture selected again"]:::server
  reset --> asyncModules[AsyncModuleLoader]:::server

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
  class reset,requester,clientRender,serverRender,sync,run new
```

`'use client'` fixtures and fixtures that aren't functions skip `FixtureWithInputs`.

`FixtureCapture` finds less in the server renderer, which was already the case before server
inputs. It never finds class state, because elements from the server only have a reference
to their component. It finds nothing in async fixtures, because their elements arrive later.

| Concern                   | Client renderer                | Server renderer              | Why they differ                                               |
| ------------------------- | ------------------------------ | ---------------------------- | ------------------------------------------------------------- |
| Selected fixture          | React state                    | Page URL                     | The server only knows what's in the request                   |
| Loading modules           | In an effect, or already there | Awaited while rendering      | Effects don't run on the server                               |
| Selecting a fixture again | `renderKey` in `FixtureModule` | `ResetOnSelect`              | The server doesn't know the `renderKey`                       |
| Running the fixture       | React calls it                 | `FixtureWithInputs` calls it | The list of inputs is only complete when the fixture finishes |
| Effect of changed state   | React renders again            | Also a request to the server | Only the server can run the fixture with other values         |

### Changing an input

On `main` there are only client inputs. Changing one never involves the server, also in
Next.js:

```mermaid
sequenceDiagram
  participant UI as Cosmos UI
  participant Browser as Renderer in the browser
  UI->>Browser: New fixture state
  Note over Browser: useFixtureInput returns the new value
```

Changing a server input starts the same way, but then goes to the server and back:

```mermaid
sequenceDiagram
  participant UI as Cosmos UI
  participant Browser as Renderer in the browser
  participant Server as Next.js server
  UI->>Browser: 1. New fixture state
  Browser->>Server: 2. New values in the query string
  Note over Server: 3. Runs the fixture with them
  Server->>Browser: 4. New elements and declared inputs
  Browser->>UI: 5. New fixture state, if the inputs changed
```

| Step | Code                                         | What it does                                                       |
| ---- | -------------------------------------------- | ------------------------------------------------------------------ |
| 1    | `FixtureProvider`                            | Receives the state, like for client inputs                         |
| 2    | `ServerInputsRequester`, `useNextNavigation` | Notices the change, and navigates with one request at a time       |
| 3    | `FixtureWithInputs`                          | Passes the values to the fixture and collects the declared inputs  |
| 4    | `ServerInputsSync`                           | Adds the declared inputs to fixture state, but keeps newer changes |
| 5    | `FixtureProvider`                            | Reports the state, like for client inputs                          |

When a client component changes an input with `useServerInputs`, step 1 happens inside the
renderer, and the UI receives the new value right away.

Two components handle this because they have to be in different places:

- `ServerInputsRequester` is **outside** all other decorators. When a fixture fails, an
  error decorator removes everything inside it, and changing the value back still has to
  work.
- `ServerInputsSync` is **inside** them. A decorator can hide the fixture, which then
  never runs and never declares its inputs.

### What else is different from `main`

| In Next.js, when you                | On `main`                          | With server inputs                           |
| ----------------------------------- | ---------------------------------- | -------------------------------------------- |
| Render a server fixture             | It receives `searchParams`         | It also receives `inputs`                    |
| Select another fixture              | The URL changes                    | The new URL also has shared values           |
| Click on the selected fixture again | Nothing is reset                   | Inputs and component state are reset         |
| Open a fixture in full screen       | The URL has the fixture            | It also has the values of server inputs      |
| Type quickly in an input            | Each change renders in the browser | The server renders at most once every 300 ms |

### What components can find out

| Signal                                     | Question it answers                                                    |
| ------------------------------------------ | ---------------------------------------------------------------------- |
| `requestServerInputs` in `RendererContext` | Can this renderer request other values?                                |
| `DeclaredInputsContext`                    | Is this component rendered by a fixture that was loaded on the server? |

Both are needed. A static export is loaded on the server but can't request other values.

### How the code is split

Each loader passes its own way to render a fixture to `FixtureModule`, like it does with
`renderMessage`. This is the only place that decides between client and server:

```tsx
// ClientFixtureLoader
<FixtureModule
  {...modules}
  {...selected}
  globalDecorators={globalDecorators}
  renderFixture={renderFixture} // <ClientFixture fixture={fixture} />
/>

// ServerFixtureLoader
<FixtureModule
  {...modules}
  {...selected}
  globalDecorators={[ServerInputsDecorator, ...globalDecorators]}
  renderFixture={fixture => (
    <ServerFixture
      fixture={fixture}
      fixtureProps={fixtureProps}
      inputValues={inputValues}
    />
  )}
/>
```

**`FixtureModule` and `DecoratedFixture` don't know that there is a server.** Only `ServerFixtureLoader` and
`ServerFixture` import from `serverInputs/`, apart from the public exports. This also keeps
that code out of `ClientFixtureLoader`, which every Vite and React Native renderer uses.

**`ServerInputsRequester` is added by a decorator.** The first global decorator is the
outermost one, which is the place it needs.

**`renderFixture` is defined once in the client loader.** `DecoratedFixture` keeps its
elements between renders, and a new function would make it render the fixture again. This
doesn't matter on the server, which renders once per request.

**Both fixture components add their own `FixtureCapture`.** It's three lines, and sharing
them would need another condition or component.

**`ResetOnSelect` is temporary.** Slice 2 replaces it and the key in `FixtureModule` with a
single one in `FixtureProvider`, which both renderers share and which runs in the browser.
It also keeps global state, like dark mode, which this branch loses.

| Alternative                                     | Why not                                                        |
| ----------------------------------------------- | -------------------------------------------------------------- |
| A `type: 'client' \| 'server'` prop             | Shared components would still decide and pass everything down  |
| `ClientFixtureModule` and `ServerFixtureModule` | Duplicates picking the export, options and the reset key       |
| Always rendering `ServerInputsRequester`        | It does nothing on the client, but would be in the shared path |

## One concept

Server inputs started out as "fixture params", with their own panel. The difference is
only who reads the value, the server or the client, which the code already shows. In
the UI both are controls that change what a fixture renders, so users only have to
learn about inputs. It also avoids confusion with the `params` of Next.js pages.

They have separate keys in the fixture state because a server input and a client input
with the same name would keep overwriting each other.

## Where values live

**In fixture state, next to client inputs.** The alternative was the playground URL,
next to the selected fixture.

|                                | Fixture state       | Playground URL        |
| ------------------------------ | ------------------- | --------------------- |
| Reloading the playground       | Resets all inputs   | Keeps values          |
| Playground links and Back      | Only the fixture    | Also the values       |
| Full screen links              | Include the values  | Include the values    |
| Changes made in full screen    | Stay in that window | Also update the panel |
| Full screen without playground | Can change values   | Can't change values   |
| Messages                       | No new ones         | Three new ones        |

**All inputs follow one rule.** They're in the same panel, so only some of them
surviving a reload would be confusing.

**Values belong in the URL of the renderer, not of the playground.** They decide what
the renderer renders. The playground URL only says which fixture is selected. A set of
values can be kept by bookmarking the full screen page.

Keeping values after a reload is useful, and Storybook does it, but for all controls.
That can be a separate feature, for server and client inputs together.

## Decisions

**Query string, not path.** Changing the query string keeps client state and even
the same DOM nodes, while changing the path rebuilds the fixture. Paths would also
need every combination of values at build time in static exports.

**Declared inside the fixture, not in `options`.** Options are per file, while
inputs are per fixture, and the options of a select can come from a query. The cost
is that inputs are only known after the fixture runs.

**Declared while the fixture runs, not before.** Declaring inputs up front, like
`withInputs({ year: number(…) }, fixture)`, would be simpler to implement, but the options
of an input couldn't come from a query or depend on another input. The cost is that
`FixtureWithInputs` has to call the fixture itself to know when it's done. This is safe
because server components have no state and never render again. `'use client'` fixtures are
still rendered as elements.

**An `inputs` prop, not an imported function.** An imported function would need
request-scoped global state. The cost is that `'use client'` fixtures don't receive
them, because functions can't be passed to the client. They can use client inputs.

**One request at a time, at most every 300 ms.** Next.js doesn't cancel outdated
requests, so changing an input quickly would run the fixture and its queries for every
value. The first change is requested right away. The next ones wait, and only the
latest values are requested. The cost is that the last value starts later when a query
is slow.

**One hook for reading and changing.** A hook that only changes inputs would leave
the client with values from the last server render, and two quick clicks on a sort
header would count as one.

**Sharing is opt-in (`shared: true`).** A shared value carries over to the next
fixtures that declare the same input, until it's changed or reset.

Without `shared`, a value is forgotten when another fixture is selected. This is the
default because the same name can mean different things, like "year" as a filter or as
a start date.

**Selecting the same fixture again starts over.** The renderer mounts the fixture again
once the server responds, which resets server inputs, client inputs and component state
together. Only shared values are kept. Renderers without a server already did this.

**Sorting can be an input.** This also works when the client doesn't have all the
rows. The cost is that every change runs the fixture's queries again.

## Limits

- Inputs have to be declared by the fixture function. Declaring them in a nested
  component of an async fixture throws an error that explains what to do.
- Inputs declared after `React.use` get their value, but don't show up in the panel.
  React has no official way to tell a suspended fixture from a failed one.
- `useServerInputs` returns no inputs in decorators and `'use client'` fixtures.
- Changes made in a full screen window don't reach the playground.
- Full screen links don't include client inputs, so a full screen window can open with
  the current server inputs and default client inputs. This and other existing problems
  are described in [Fixture state sync](fixture-state-sync.md).
- Selecting the same fixture again loses global state set by UI plugins, like dark mode,
  until S5 in that plan is fixed.
- A shared value equal to the default of its fixture isn't carried over, because
  choosing the default is the same as resetting. The next fixture uses its own default.
- When the limits or options of an input depend on another input, an outdated response
  can discard a newer change. Avoiding this would need to know which request each
  response belongs to.
- A shared value also reaches fixtures that declare the same input without `shared`.
  Preventing this would need a second query param, because the server only gets values.
- Inputs have their default value without `readSearchParams`, which includes static
  exports. A warning explains this in development.
- Two playground tabs with the same fixture can overwrite each other's values in
  full screen windows.

## Not included

- A loading indicator for slow queries. The previous result stays on screen.
- `shared`, dates and number ranges for client inputs. The input types and controls
  added here can be reused.
