# Server inputs

Fixture inputs for fixtures rendered on the server. The core is merged. This plan has everything that's left, including [Fixture state sync](0004-fixture-state-sync.md), which came out of this work and has its own file.

- [Behavior](#behavior) and [limits](#limits)
- [Merged so far](#merged-so-far)
- [Follow-ups](#follow-ups), in order
- [How it works](#how-it-works) on `main`

## Problem

Fixture inputs (`useFixtureInput`, `useFixtureSelect`) are client state. A server component can't read them, so a fixture that needs an input for a database query has two bad options:

- Bridge the client state to the server with an effect and a cookie or URL change. This renders the client for nothing and keeps two copies in sync.
- Build controls inside the fixture that change the URL. The Cosmos UI doesn't know about them.

## API

```tsx
import type { ServerFixtureProps } from 'react-cosmos';

export default async ({ inputs }: ServerFixtureProps) => {
  const currency = inputs.select('currency', { options: ['EUR', 'USD'] });
  const year = inputs.number('year', { defaultValue: 2026 });
  return <Orders orders={await getOrders({ currency, year })} />;
};
```

There's also `inputs.string` and `inputs.boolean`. It needs `readSearchParams: true` in `nextCosmosPage`. The [Next.js guide](../docs/pages/docs/getting-started/next.mdx#server-inputs) has the details.

## Behavior

- **One panel.** Server inputs are in the existing Inputs panel, before the inputs of client components. Changing one renders the fixture again on the server and keeps its client state.
- **Resetting.** Selecting any fixture, including the open one, or reloading the Cosmos UI resets server inputs together with client inputs and component state, like in [Reset fixtures](0002-reset-fixtures.md).
- **Changing values quickly** makes one request at a time. The last value is always rendered.
- **A fixture that fails after a change keeps its inputs in the panel,** so the value can be changed back.

**Which value wins.** For each input that a fixture declares:

1. The value in fixture state, if the input is there. It's the user's latest change, which the server may not have seen yet.
2. Otherwise, the value that the server rendered with, which comes from the renderer URL.
3. The default, if there's no value or it doesn't fit the declared input, like a wrong type or an option that doesn't exist.

Only values that differ from their default are kept in the URL. An input that's at its default follows the fixture when the default changes.

## Limits

We accept these. Problems that we want to solve are [follow-ups](#follow-ups).

- Inputs have to be declared by the fixture function. Declaring them in a nested component of an async fixture throws an error that explains what to do.
- `'use client'` fixtures don't receive `inputs`, because functions can't be passed to the client. They can use client inputs.
- Without `readSearchParams`, which includes static exports, inputs always have their default value and aren't in the panel.
- The props of async fixtures aren't in the panel. These fixtures often pass entire query results as props. With 67,000 rows, that sent 21 MB of fixture state to the UI.
- Values are in the URL, so a very long string can exceed the limit of the server.
- A URL value that doesn't fit makes the server render twice: once with the default, and again after the value is removed from the URL.
- When the options of an input depend on another input, an outdated response can discard a newer change. For example, `max` sets how many options `pick` has: change `max` from 20 to 5 and right back to 20, then choose option 15 before the fixture updates. `pick` goes back to its default. Avoiding this would need to know which request each response belongs to.
- Two Cosmos UI tabs with the same fixture can overwrite each other's values in full screen windows.
- UI plugins that use `InputsActionSlot` get server and client inputs in one object, so they only see the client input when two have the same name.

**Not planned:** a loading indicator for slow queries (the previous result stays on screen), and shared values, dates and number ranges for client inputs.

## Merged so far

| What                                                                                                                       | PR                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lazy fixtures don't render twice, and select options can be `readonly`                                                     | [#1830](https://github.com/react-cosmos/react-cosmos/pull/1830), [#1831](https://github.com/react-cosmos/react-cosmos/pull/1831)                                  |
| Fixture errors are caught while other updates are pending                                                                  | [#1832](https://github.com/react-cosmos/react-cosmos/pull/1832)                                                                                                   |
| Selecting a fixture again resets it in all renderers                                                                       | [#1834](https://github.com/react-cosmos/react-cosmos/pull/1834), [#1835](https://github.com/react-cosmos/react-cosmos/pull/1835) ([plan](0002-reset-fixtures.md)) |
| The loaders decide how a fixture is rendered                                                                               | [#1836](https://github.com/react-cosmos/react-cosmos/pull/1836)                                                                                                   |
| **Core:** the `inputs` prop, shown in the panel and rendered again on the server. Replaces the `searchParams` fixture prop | [#1837](https://github.com/react-cosmos/react-cosmos/pull/1837)                                                                                                   |

## Follow-ups

| #   | Follow-up                                                                                   | Kind         | In #1814 | Needs |
| --- | ------------------------------------------------------------------------------------------- | ------------ | -------- | ----- |
| 1   | [Lost client state in Next.js](#lost-client-state-in-nextjs)                                | Bug          | No       |       |
| 2   | [Base path in static exports](#base-path-in-static-exports)                                 | Bug          | No       |       |
| 3   | [Warning without `readSearchParams`](#warning-without-readsearchparams)                     | Improvement  | Yes      |       |
| 4   | [Inputs of fixtures that fail when they load](#inputs-of-fixtures-that-fail-when-they-load) | Improvement  | Partly   |       |
| 5   | [`useServerInputs`](#useserverinputs)                                                       | Feature      | Yes      |       |
| 6   | [Number options](#number-options)                                                           | Feature      | Partly   |       |
| 7   | [Dates](#dates)                                                                             | Feature      | Yes      | 6     |
| 8   | [Input values in new windows](#input-values-in-new-windows)                                 | Improvement  | Yes      |       |
| 9   | [Receive fixture state before the fixture loads](0004-fixture-state-sync.md#slices)         | Sync: S2, S3 | No       |       |
| 10  | [Inputs together with global state](0004-fixture-state-sync.md#slices)                      | Sync: S4     | No       |       |
| 11  | [Send inputs to renderers that open later](0004-fixture-state-sync.md#slices)               | Sync: S1     | No       | 9     |
| 12  | [Panel after reloading the UI](0004-fixture-state-sync.md#slices)                           | Sync: S6     | No       |       |
| 13  | [Global state on other fixtures](0004-fixture-state-sync.md#slices)                         | Sync: S7     | No       |       |
| 14  | [Props in renderers that open later](0004-fixture-state-sync.md#slices)                     | Sync: S5     | No       | 11    |
| 15  | [Shared values](#shared-values)                                                             | Feature      | Yes      | 8     |
| 16  | [Fewer requests](#fewer-requests)                                                           | Optional     | Yes      |       |
| 17  | [Clean up](#clean-up)                                                                       | Last         |          |       |

The order makes each PR easy to review and test on its own. "Needs" is a hard dependency, and the rest is a preference: renderer bugs first, then changes to the server side, input types, and URLs. Shared values come after fixture state sync, because both change the same code.

**How we work on them:**

1. Each one is a small PR from `main`, which also updates the docs and this plan: what changed, and what we learned. The first one that touches the docs also fixes [Fixture modules](../docs/pages/docs/fixtures/fixture-modules.mdx), which says that component fixtures have no props, and links to server inputs from [Fixture inputs](../docs/pages/docs/fixtures/fixture-inputs.mdx).
2. Nothing is released until all of them are in, except the optional one.
3. [#1814](https://github.com/react-cosmos/react-cosmos/pull/1814) has a working version of the ones marked "Yes", built on top of the merged core. **It's a reference, not a template.** It won't be merged or kept up to date with `main`.

The problems below happen on `main` as of [`4c66e90a0`](https://github.com/react-cosmos/react-cosmos/commit/4c66e90a0), with Next.js 16.5.3. Use the [test fixtures](#test-fixtures) to reproduce them.

### Lost client state in Next.js

Sync fixtures can lose client state when an input changes, and their props can go missing from the panel. It comes first because it makes the others harder to test.

- **In dev** it's random: a counter was reset in 4 of 10 changes.
- **In production** it depends on the size of the output. With [`Rows`](#test-fixtures), click the button and change `rows` from 3 to 60: the counter is reset, and again when going back to 3.
- Async fixtures keep their state.

React sends an element in a lazy wrapper in these cases, also when about 3,200 characters come before it. `FixtureCapture` doesn't look inside. Unwrapping it, also in nested children, fixed both in a quick test. Check what happens when the wrapped element hasn't arrived yet, because unwrapping it then suspends the whole fixture.

### Base path in static exports

Not related to inputs. With `basePath: '/base'` in Next.js and `"export": "/base/cosmos/<fixture>.html"` as the renderer URL, selecting a fixture in a [static export](../docs/pages/docs/getting-started/next.mdx#static-export) opens `/base/base/cosmos/…`, which doesn't exist. Next.js adds the base path to relative URLs in `router.replace`.

### Warning without `readSearchParams`

Inputs are missing from the panel and nothing says why. A warning in the browser console during development can explain it, when a fixture declares inputs.

### Inputs of fixtures that fail when they load

If a fixture fails with its default values, its inputs aren't in the panel, so there's no way to choose others. See [`Fails`](#test-fixtures).

`FixtureWithInputs` knows the inputs when an async fixture throws. It has to render the error after they're in fixture state, because effects don't run when a component fails on its first render.

**To decide:** solve it for sync fixtures, or accept it as a limit? `React.use` also throws, so a failure can only be told apart by relying on React internals. Recommended: accept it.

### `useServerInputs`

Client components can read and change server inputs, for example to sort a table on the server by clicking on its header:

```tsx
'use client';
const [inputs, updateInputs] = useServerInputs<{ desc: boolean }>();
updateInputs({ desc: !inputs.desc });
```

- The values change right away, before the server responds. The hook also reads the declared inputs from a context, because fixture state only has them after an effect.
- It returns no inputs in `'use client'` fixtures and decorators.
- Changes made in a full screen window don't reach the Cosmos UI. That's a known limit of [Fixture state sync](0004-fixture-state-sync.md#known-limits), but its slices need this hook to test that they don't undo these changes.

### Number options

`min` and `max`, and values out of range aren't accepted. Typing a year makes a request for every digit now: 2, 20, 202 and 2025. With `min: 2020` there's only one. This needs a `number` input type with its own UI plugin, and allowing to type numbers below the minimum. The reference changes the shared `NumberInput` component for that, which also affects the width and height of the responsive preview.

**To decide:** an integer or step option, which isn't in #1814. `2023.5` is accepted as a year now, which can break a query. Recommended: `integer: true`.

### Dates

`inputs.date`, with ISO dates like `2026-01-31`, `min` and `max`. Uses the range checks of [number options](#number-options), and has its own UI plugin.

### Input values in new windows

Change `rows` in the panel and open the fixture in full screen, or open a blank remote renderer. Both show the default until the next change.

- **Full screen:** the button adds the values to the URL, so a set of values can also be bookmarked. Client inputs aren't included. `FixtureProvider` doesn't have to change.
- **Blank remote renderers** already receive the values with the selection, but Next.js navigates without them. `RendererProvider` has to pass that state to the `selectFixture` prop of the platform, and `NextRendererProvider` has to put the values in the URL. In #1814 this is part of shared values.

It comes before fixture state sync, which also sends the values in a message. After that, a URL without them would go unnoticed.

**Limit:** bookmarked values are only safe without the Cosmos UI. If the UI has the same fixture open, its next change, like toggling dark mode, replaces them with its own. This already happens on `main`.

### Fixture state sync

9 to 14. The renderers and the Cosmos UI can lose each other's fixture state. [Its plan](0004-fixture-state-sync.md) has the scenarios, which all still happen on `main`, and what to know before each [slice](0004-fixture-state-sync.md#slices).

### Shared values

With `shared: true`, a value carries over to the next fixtures that declare the same input. It's also kept when selecting the open fixture again. The UI remembers shared values and sends them with the next selection.

It comes after fixture state sync, because both change how `RendererCore` handles selections and new renderers.

- **Bug in #1814:** choose USD in a shared input, then select a `'use client'` fixture twice. The panel shows `currency`, which that fixture doesn't declare. Only `ServerInputsStateSync` removes undeclared inputs, and these fixtures don't have it.
- **Limit:** a shared value also reaches fixtures that declare the same input without `shared`. Preventing this would need a second query param, because the server only gets values.
- **To decide:** should choosing the default also carry over? Two fixtures share `currency`, with the defaults EUR and RON. Choosing USD in the first one carries over, but going back to EUR shows RON in the second one. Recommended: yes.

### Fewer requests

At most one request every 300 ms. Changing an input 6 times in 0.4 seconds makes 4 requests now, and 3 with the limit, when the fixture takes 150 ms. Probably not worth it, because `min` already avoids most requests while typing.

### Clean up

Close [#1814](https://github.com/react-cosmos/react-cosmos/pull/1814), and delete its branch and the older `fixture-params` branch, an unfinished first attempt.

### Test fixtures

Add these to the [Next.js test app](0004-fixture-state-sync.md#nextjs-test-app), and set `readSearchParams: true` in the Cosmos page.

`Counter.tsx`

```tsx
'use client';
import { useState } from 'react';

export function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

`Rows.fixture.tsx`

```tsx
import type { ServerFixtureProps } from 'react-cosmos';
import { Counter } from './Counter';

export default ({ inputs }: ServerFixtureProps) => {
  const rows = inputs.number('rows', { defaultValue: 3 });
  return (
    <div>
      <ul>
        {Array.from({ length: rows }, (_, i) => (
          <li key={i}>Row {i}, with enough text to make the output large</li>
        ))}
      </ul>
      <Counter />
    </div>
  );
};
```

`Fails.fixture.tsx`

```tsx
import type { ServerFixtureProps } from 'react-cosmos';

export default async ({ inputs }: ServerFixtureProps) => {
  const year = inputs.number('year', { defaultValue: 2026 });
  if (year === 2026) throw new Error('No data for 2026');
  return <p>{year}</p>;
};
```

## How it works

This describes `main`, without the follow-ups.

1. The fixture runs on the server and declares its inputs.
2. The renderer adds them to the fixture state, under `serverInputs`. They have the same shape as client inputs, which are under `inputs`.
3. The Cosmos UI shows both in the same panel. Changing one changes the fixture state, with the existing messages.
4. The renderer puts the values that differ from their defaults in its `inputs` query param, and Next.js renders the fixture again.

| What                                 | Who owns it                                                         |
| ------------------------------------ | ------------------------------------------------------------------- |
| Current inputs, with their values    | Fixture state, in `FixtureProvider`                                 |
| Values for the next server render    | The renderer URL                                                    |
| If a request is pending              | `NextRendererProvider`, which shares it through `NavigationContext` |
| Inputs from the last server render   | The server, which passes them to `ServerInputsStateSync`            |
| Render key and initial fixture state | `RendererProvider`                                                  |

### Rendering a fixture

"Client" and "server" in component names mean **where fixture modules are loaded**, not whether a fixture has the `'use client'` directive. The server renderer loads both kinds.

Blue is only in the client renderers, green only in the server renderer, and gray is shared. [Fixture state sync](0004-fixture-state-sync.md#how-the-renderer-works) describes the rest of the renderer.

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
  provider -.-> urlSync["ServerInputsUrlSync<br/>puts changed values in the URL"]:::server

  decorators --> clientCapture["FixtureCapture<br/>props and class state"]:::shared
  decorators --> run["FixtureWithInputs<br/>calls the fixture with inputs"]:::server
  clientCapture --> clientFixture["User's fixture"]
  run --> stateSync["ServerInputsStateSync<br/>adds declared inputs to fixture state"]:::server
  run --> serverCapture["FixtureCapture<br/>props, but not in async fixtures"]:::shared
  serverCapture --> serverFixture["Output of the user's fixture"]

  classDef client fill:#dbeafe,stroke:#2563eb,color:#111
  classDef server fill:#dcfce7,stroke:#16a34a,color:#111
  classDef shared fill:#f3f4f6,stroke:#6b7280,color:#111
```

- **`ServerInputsUrlSync` is outside all other decorators.** When a fixture fails, an error decorator removes everything inside it, and changing the value back still has to work. `NextDecorator`, the first global decorator, puts it there.
- **`ServerInputsStateSync` is inside them.** A decorator can hide the fixture, which then never runs and never declares its inputs.
- **`FixtureWithInputs` calls the fixture function itself,** to know when it's done declaring inputs. `'use client'` fixtures and fixtures that aren't functions skip it.

`FixtureCapture` finds less in the server renderer, also without server inputs. It never finds class state, because elements from the server only have a reference to their component.

`ClientFixtureLoader` and `ServerFixtureLoader` pass their own `renderFixtureNode` to `FixtureModule`, like they do with `renderMessage`. **`FixtureModule` and `DecoratedFixture` don't know that there is a server.** Requests are only in `react-cosmos-next`.

### Changing an input

```mermaid
sequenceDiagram
  autonumber
  participant UI as Cosmos UI
  participant FP as FixtureProvider
  participant URL as ServerInputsUrlSync
  participant S as Next.js server
  participant Sync as ServerInputsStateSync
  UI->>FP: New fixture state
  FP->>URL: Changed inputs
  Note over URL: Waits for the previous request
  URL->>S: New values in the query string
  Note over S: FixtureWithInputs runs<br/>the fixture with them
  S-->>Sync: New elements and declared inputs
  Sync->>FP: Declared inputs, but keeps newer changes
  FP->>UI: New fixture state, if the inputs changed
```

There's no queue. `ServerInputsUrlSync` compares fixture state with the URL again when a request is done, so only the latest values are requested. `NextRendererProvider` knows if one is pending from `useTransition`.

### Selecting the same fixture again

1. `RendererProvider` changes the render key, and `NextRendererProvider` navigates to the URL of the fixture without input values.
2. `FixtureProvider` mounts again, and everything inside it resets.
3. Until the server responds, the rendered inputs still have the values from before. `ServerInputsStateSync` uses their defaults instead.

The fixture shows its previous output until the response arrives. Changes made in the meantime are kept.

### Parts that look optional

| Without                                                | What happens                                                                                                          |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Using defaults until the server responds to a reset    | The old values come back                                                                                              |
| One request at a time                                  | Changing a value and quickly changing it back leaves the fixture with the wrong one                                   |
| Merging declared inputs with newer changes             | Endless requests, alternating between two values                                                                      |
| Requesting values from outside the other decorators    | A failed fixture can't recover                                                                                        |
| Adding the inputs again when fixture state is replaced | Inputs are sometimes missing from the panel with the dark mode plugin                                                 |
| Ignoring server inputs in `ErrorCatch`                 | Changing an input of a failed fixture tries it again before the server responds, which crashes the page in Next.js 15 |

## Decisions

These also cover the follow-ups.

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

**One request at a time.** Next.js doesn't cancel outdated requests, so changing an input quickly would run the fixture and its queries for every value. The first change is requested right away, and then only the latest values. The cost is that the last value starts later when a query is slow.

**One hook for reading and changing** ([`useServerInputs`](#useserverinputs)). A hook that only changes inputs would leave the client with values from the last server render, and two quick clicks on a sort header would count as one.

**Sharing is opt-in** ([shared values](#shared-values)). The same name can mean different things, like "year" as a filter or as a start date.
