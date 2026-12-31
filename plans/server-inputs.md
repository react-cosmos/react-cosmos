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
