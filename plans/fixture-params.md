# Fixture params

Playground controls for fixtures rendered on the server. See the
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

| Side   | API                  | Purpose                                     |
| ------ | -------------------- | ------------------------------------------- |
| Server | `params` prop        | Declare params and get their values         |
| Client | `useFixtureParams()` | Read the latest values and request new ones |

```tsx
export default async ({ params }: { params: FixtureParams }) => {
  const year = params.number('year', { defaultValue: 2026 });
  const desc = params.boolean('desc', { defaultValue: false });
  return <Table rows={await query(year, desc)} />;
};
```

```tsx
'use client';
const [params, updateParams] = useFixtureParams<{ desc: boolean }>();
updateParams({ desc: !params.desc });
```

## How it works

1. The fixture runs on the server and declares its params.
2. The renderer adds them to the fixture state, under `params`. They have the same
   shape as `inputs`, so the playground shows them with the same controls.
3. The user changes a param, which changes the fixture state like any input.
4. The renderer puts the values in its `params` query param, and Next.js renders the
   fixture again.

This uses the existing fixture state messages. In the code, `declaredParams` are the
params from the last server render, and `fixtureParams` are only the values that
differ from their defaults.

`mergeFixtureParams` combines new declarations with values changed in the meantime.
Values that don't fit fall back to the default. This covers values from another
fixture, URLs edited by hand and options that no longer exist.

Params stay in the panel when the fixture fails, so a value that caused the error can
be changed back.

## Where values live

**In fixture state, next to inputs.** The alternative was the playground URL, next to
the selected fixture.

|                                | Fixture state       | Playground URL        |
| ------------------------------ | ------------------- | --------------------- |
| Reloading the playground       | Resets, like inputs | Keeps values          |
| Playground links and Back      | Only the fixture    | Also the values       |
| Full screen links              | Include the values  | Include the values    |
| Changes made in full screen    | Stay in that window | Also update the panel |
| Full screen without playground | Can change values   | Can't change values   |
| Messages                       | No new ones         | Three new ones        |

**All controls follow one rule.** Params and inputs look the same in the panel, so
only one of them surviving a reload would be confusing.

**Params belong in the URL of the renderer, not of the playground.** They decide what
the renderer renders. The playground URL only says which fixture is selected. A set of
values can be kept by bookmarking the full screen page.

Keeping values after a reload is useful, and Storybook does it, but for all controls.
That can be a separate feature, for inputs and params together.

## Decisions

**Query string, not path.** Changing the query string keeps client state and even
the same DOM nodes, while changing the path rebuilds the fixture. Paths would also
need every combination of values at build time in static exports.

**Declared inside the fixture, not in `options`.** Options are per file, while
params are per fixture, and the options of a select can come from a query. The cost
is that params are only known after the fixture runs.

**A `params` prop, not an imported function.** An imported function would need
request-scoped global state. The cost is that `'use client'` fixtures don't receive
params, because functions can't be passed to the client. They can use fixture
inputs.

**One request at a time, at most every 300 ms.** Next.js doesn't cancel outdated
requests, so changing a param quickly would run the fixture and its queries for every
value. The first change is requested right away. The next ones wait, and only the
latest values are requested. The cost is that the last value starts later when a query
is slow.

**One hook for reading and changing.** A hook that only changes params would leave
the client with values from the last server render, and two quick clicks on a sort
header would count as one.

**Sharing is opt-in (`shared: true`).** A shared value carries over to the next
fixtures that declare the same param, until it's changed or reset. Clicking on the
selected fixture again resets its other params, but keeps the shared ones.

Without `shared`, a value is forgotten when another fixture is selected. This is the
default because the same name can mean different things, like "year" as a filter or as
a start date.

**Sorting can be a param.** This also works when the client doesn't have all the
rows. The cost is that every change runs the fixture's queries again.

## Limits

- Params have to be declared by the fixture function. Declaring them in a nested
  component of an async fixture throws an error that explains what to do.
- Params declared after `React.use` get their value, but don't show up in the panel.
  React has no official way to tell a suspended fixture from a failed one.
- `useFixtureParams` returns no params in decorators and `'use client'` fixtures.
- Changes made in a full screen window don't reach the playground, like inputs.
- A shared value also reaches fixtures that declare the same param without `shared`.
  Preventing this would need a second query param, because the server only gets values.
- Params have their default value without `readSearchParams`, which includes static
  exports. A warning explains this in development.
- Two playground tabs with the same fixture can overwrite each other's values in
  full screen windows.

## Not included

- A loading indicator for slow queries. The previous result stays on screen.
- `number` and `date` in `useFixtureInput`. The input types and controls added here
  can be reused.
