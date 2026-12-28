# Fixture params

Playground controls for fixtures rendered on the server.

## Problem

Fixture inputs (`useFixtureInput`, `useFixtureSelect`) are client state. A server
component can't read them, so a fixture that needs an input for a database query
has two bad options today:

- Bridge the client state to the server with an effect and a cookie or URL
  change. This renders the client for nothing and keeps two copies in sync.
- Build controls inside the fixture that change the URL. The playground doesn't
  know about them.

## API

```tsx
import type { FixtureParams } from 'react-cosmos-next';

export default async ({ params }: { params: FixtureParams }) => {
  const currency = params.select('currency', { options: ['EUR', 'USD'] });
  const year = params.number('year', { defaultValue: 2026, min: 2021 });
  const rows = await query(currency, year);
  return <Table rows={rows} />;
};
```

| Method    | Arguments                  | Returns               |
| --------- | -------------------------- | --------------------- |
| `select`  | `options`, `defaultValue?` | One of the options    |
| `string`  | `defaultValue`             | `string`              |
| `boolean` | `defaultValue`             | `boolean`             |
| `number`  | `defaultValue, min?, max?` | `number`              |
| `date`    | `defaultValue, min?, max?` | ISO date (YYYY-MM-DD) |

All methods also accept `shared: true`, which carries the value over to other
fixtures that declare the same param. Other values are forgotten when selecting
another fixture, like fixture inputs.

Client components can change params with a hook, for example to sort a table by
clicking on its header:

```tsx
const updateFixtureParams = useUpdateFixtureParams();
updateFixtureParams({ sort: 'price', desc: true });
```

Reading a param also declares it. Declared params show up in a "Params" panel
above "Inputs". Requires `readSearchParams: true` in `nextCosmosPage`.

## How it works

1. The fixture runs on the server and declares its params.
2. The renderer reports the declarations (`fixtureParamsChange`).
3. The user changes a param. The playground stores the value in its URL and posts all
   param values (`setFixtureParams`).
4. The renderer puts them in the `fixtureParams` query param with
   `router.replace`, and Next.js renders the fixture again.

**The playground owns values, the fixture owns declarations.** No current value
is ever synced back, so there's nothing to reconcile. Both sides use the same
function, `resolveFixtureParam`, to decide if a value fits a declaration, and use
the default if it doesn't. This covers three cases with one rule: values carried
over from another fixture, URLs edited by hand, and options that no longer exist.

Behavior that follows:

- Shared values are remembered by name while the playground is open, and are
  included when selecting a fixture, so the first render already uses them.
- Values are stored in the playground URL, next to the selected fixture. They
  survive reloads, work with the back button and can be shared as links. Changing
  a param replaces the current history entry.
- Reloading the renderer keeps all values.
- Clicking on the selected fixture again resets all its params, including shared
  ones.
- Updates from fixtures go through the playground (`updateFixtureParams`), which
  remains the only owner of values. They need a connected playground.
- Resetting a param forgets its value.
- The full screen URL includes the values, and stays in sync.
- Other query params, like `locked`, are preserved.

## Decisions

**Query string, not path.** Changing the query string kept the sort order and
even the same DOM node. Changing the path segment rebuilt the fixture. Paths
would also need every combination of values at build time in static exports.

**Declared inside the fixture, not in `options`.** Options are per file, while
params are per fixture, and select options can come from a query. The cost is
that params are only known after the fixture runs.

**A `params` prop, not an imported function.** An imported function would need
request-scoped global state. The prop is explicit and easy to test. The cost is
that `'use client'` fixtures don't receive it, because functions can't be passed
to the client. They can use fixture inputs.

**A separate message and panel.** Reusing fixture state would bring back the
wasted client render. The panel reuses the Inputs panel and input plugins.

**No strict rule about the URL.** Only one reserved query param is used, and
App Router fixtures couldn't use a memory router anyway.

**The router owns values.** They're part of its parsed URL params, like the
selected fixture. No other plugin keeps a copy. The router also remembers shared
values in memory, because the URL only describes the current fixture.

**Sharing is opt-in.** The same name can mean different things, like "year" as a
filter or as a start date. A shared value also reaches fixtures that declare the
same param without `shared`, because values are matched by name.

**Sorting can be a param.** Sorting on the server scales better, because it also
works when the client doesn't have all the rows, like with paginated results. The
cost is that every change runs the fixture's queries again, so slow queries are
worth optimizing or caching in the app.

## Edge cases

- **Late declarations.** Params must be declared by the fixture function. Doing it
  in a nested component throws an error that explains what to do.
- **Failing fixtures.** Next.js used to replace the entire page, which
  disconnected the renderer. An error boundary now keeps it connected, and params
  are reported even if the fixture throws, so a bad value can be changed back.
  This also helps fixtures without params. Next.js redirects and not found errors
  are rethrown.
- **Fast changes.** Next.js drops outdated requests and the last value wins. New
  values are compared with the last requested ones, not with the current URL, which
  is only updated after the server responds.
  Incomplete dates and out of range numbers are never sent.
- **Missing `readSearchParams`.** The panel is hidden, so a warning explains why.
  It's only logged in development.
- **Static exports.** Without `readSearchParams` fixtures use defaults and the
  panel is hidden. With it, `next build` fails with Next.js's own error. Projects
  that need both can set the flag from an environment variable.

## Measurements

From a real project with database queries, using the Next.js dev server:

| What                                | Result               |
| ----------------------------------- | -------------------- |
| Requests per change                 | 1                    |
| Client renders per change           | 1 (2 in Strict Mode) |
| Time from change to updated fixture | About 300 ms         |
| Requests when typing "2023"         | 1                    |

## Compatibility

All message fields are additive. An older renderer ignores `setFixtureParams` and
never declares params, so the panel stays hidden. An older playground ignores
`fixtureParamsChange`, so fixtures use defaults.

Tested with Next.js 15.5.6 and 16.5.3, including production servers and static
exports.

## Not included

- A loading indicator for slow queries. The previous result stays on screen.
- `number` and `date` in `useFixtureInput`. The input types and controls added
  here can be reused.
