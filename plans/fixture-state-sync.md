# Fixture state sync

What's wrong with how the Cosmos UI and its renderers share fixture state, and how to reproduce it. Solutions are planned separately, one slice at a time (see [Slices](#slices)).

## Summary

- The renderer handles _which fixture_ is selected at its root, but _the state of that fixture_ only once the fixture has loaded. **State that arrives before that is lost.** This is the central problem.
- **The UI doesn't always send what it has.** A renderer that opens with the right fixture only gets global state, not the inputs.
- Smaller, separate problems involve global state, props, and selecting the same fixture again in Next.js.

The main renderer leads and the others follow. Clicking in a component or changing an input should show up in every browser and device that has the fixture open.

## Scenarios

The backlog. Each slice should fix some of these and break none. All were reproduced in Chromium on `f2bc10b41`.

| #   | Scenario                                          | Where                         |
| --- | ------------------------------------------------- | ----------------------------- |
| S1  | A renderer opens later and shows default inputs   | All                           |
| S2  | A change is lost while a fixture loads            | Lazy or slow fixtures         |
| S3  | Dark mode is missing on slow fixtures             | Next.js, dark mode plugin     |
| S4  | Inputs are missing from the panel with dark mode  | Next.js, dark mode plugin     |
| S5  | Selecting the open fixture again doesn't reset it | Next.js                       |
| S6  | A renderer opens later and shows original props   | All                           |
| S7  | The inputs panel is empty after reloading the UI  | No iframe, e.g. React Native  |
| S8  | A window on another fixture ignores dark mode     | Full screen, dark mode plugin |

S1, S2, S6 and S7 use the Vite example: run `npm start` in `examples/vite`. The others need the [Next.js app](#nextjs-test-app).

**S1. Default inputs in a renderer that opens later**

1. Select `CounterButton` and click the button twice.
2. Open it in full screen.

Expected 2, shows 0 until the next change. The same happens when reloading a remote, or opening one with the fixture in its URL. In Next.js it also happens in a remote that starts blank.

**S2. Change lost while a fixture loads**

1. Add `await new Promise(r => setTimeout(r, 3000));` at the top of `CounterButton.fixture.tsx`, then run `npm start -- --lazy`.
2. Select `CounterButton` and wait for it to load.
3. Open it in full screen. While the window is still blank, click the button in the main renderer.

Expected 1 in the window, shows 0 until the next change.

**S3. Dark mode missing on slow fixtures**

1. Turn dark mode on, then select `Slow`.

Expected the `dark` class on the `<html>` of the renderer, but it's missing.

**S4. Inputs missing with dark mode**

1. Turn dark mode on, then select `Client` or `Fast`.

Expected `name` in the inputs panel, but it's missing until the component changes it.

**S5. Selecting again doesn't reset**

1. Select `Client` and click its button, which shows `inside`.
2. Click on `Client` in the fixture list again.

Expected `default`, still shows `inside`. It resets in Vite.

**S6. Original props in a renderer that opens later**

1. Select `WelcomeMessage` and change the `name` prop to `Bob`.
2. Open it in full screen, or in a remote.

Expected `Hi Bob!`, shows `Hi Maggie!` until the next change. This is the `props` fixture state, read from the elements a fixture renders, not `useFixtureInput`.

**S7. Empty panel after reloading the UI**

1. Block `renderer.html` in the dev tools of the UI tab, so there's no iframe, and reload.
2. Open a remote renderer, select `CounterButton` and click the button.
3. Reload the UI.

Expected `count` in the inputs panel, but the panel is empty until the next change.

**S8. Window on another fixture ignores dark mode**

1. Turn dark mode on, select `Client` and open it in full screen.
2. Select `Fast` in the UI and turn dark mode off.

Expected no `dark` class in the window, but it stays.

## How the renderer works

```mermaid
flowchart TB
  subgraph root [Always there]
    provider["RendererProvider<br/>selected fixture, connection"]
    sync["RendererSync<br/>tells the UI it's ready<br/>receives fixture selection"]
  end
  subgraph gap [Takes time]
    loader["Module loader<br/>lazy import, server render, hydration"]
  end
  subgraph loaded [Only after the fixture loads]
    fixture["FixtureProvider<br/>owns fixture state<br/>receives and reports it"]
    capture["FixtureCapture<br/>props and class state"]
    user["User's fixture<br/>useFixtureInput, useFixtureState"]
  end
  provider --> sync --> loader --> fixture --> capture --> user
```

| Layer              | Responsible for                                           | Owns                              |
| ------------------ | --------------------------------------------------------- | --------------------------------- |
| Renderer connect   | Moving messages: `postMessage`, WebSocket or window hooks | The connection                    |
| `RendererProvider` | Making the selection and connection available             | Names found in lazy fixtures      |
| `RendererSync`     | Connecting, the fixture list, receiving a selection       | Nothing, but passes selections up |
| Module loader      | Turning a fixture path into modules                       | Imported modules                  |
| `FixtureModule`    | Picking the export, and the key that resets a fixture     | Nothing                           |
| `FixtureProvider`  | Fixture state: holding, receiving, reporting it           | **Fixture state**                 |
| `FixtureCapture`   | Copying props and class state to fixture state and back   | The previous elements             |

The selected fixture is React state in `StatefulRendererProvider`. In Next.js it comes from the page URL instead, so selecting a fixture opens a new page.

On the other side, `RendererCore` in the UI keeps one copy of the fixture state, taken from the main renderer, with global state mixed in.

### Selecting a fixture

This works, because the state travels with the selection:

```mermaid
sequenceDiagram
  participant UI
  participant Root as RendererSync
  participant Fixture as FixtureProvider
  UI->>Root: selectFixture (with state)
  Note over Root,Fixture: Fixture loads
  Root->>Fixture: Starts with that state
  Fixture->>UI: fixtureStateChange
```

### Opening a page with its fixture selected

This is every full screen window, every remote with a fixture in its URL, and every selection in Next.js. The state comes in a separate message, which can be too early:

```mermaid
sequenceDiagram
  participant UI
  participant Root as RendererSync
  participant Fixture as FixtureProvider
  Root->>UI: rendererReady
  UI--xRoot: setFixtureState (nobody receives it)
  Note over Root,Fixture: Fixture loads
  Fixture->>UI: fixtureStateChange (without it)
```

## Where it breaks

| Cause                                                                                              | Code                                            | Scenarios |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------- | --------- |
| Fixture state is only received after the fixture loads                                             | `FixtureProvider.tsx:83`                        | S2, S3    |
| The UI only sends global state to a renderer that has the right fixture                            | `rendererReady.ts:50`                           | S1        |
| That message replaces the whole state, but the UI doesn't have the inputs of the main renderer yet | `rendererReady.ts:50`, `FixtureProvider.tsx:91` | S4        |
| The reset key is always 0 in Next.js                                                               | `NextFixtureLoader.tsx:38`                      | S5        |
| Props from the source code win when a fixture mounts                                               | `FixtureCapture/props/index.ts:80`              | S6        |
| The root answers a ping, but doesn't have the fixture state                                        | `RendererSync.tsx:51`                           | S7        |
| Global state is sent for one fixture only                                                          | `setGlobalFixtureState.ts:20`                   | S8        |

S1 has a second cause: with a lazy or slow fixture, the state would arrive too early even if the UI sent it.

S6 is a known trade-off from #1614. When a fixture mounts, `FixtureCapture` can't tell if it's the first time or a hot reload, and hot reload has to show the edited source. `fixtureSelectWithState.tsx` has a skipped test for it.

### Why state lives below the loader

Until May 2023, the selected fixture and its state were stored together at the root, also in lazy mode. #1471 moved the state into `FixtureProvider` to support Server Components, where the selection comes from the server as a prop.

It follows a React principle: the fixture ID is a prop, and its state lives below it, so state can't belong to another fixture. That's worth keeping. The part that causes trouble is that `FixtureProvider` is also below the loader.

## Rules to keep

- **Every message is complete.** The next change then repairs any mismatch.
- **A renderer never waits for the UI.** Any renderer URL can be opened without the UI, e.g. for visual tests.
- **Fixture state can't belong to another fixture.**
- **Existing APIs keep working,** including `react-cosmos-dark-mode`.
- **There's room for server inputs** (#1814). They're part of fixture state, and a server render must not make the UI send its state.

## Accepted limits

- A change made only in a full screen window is lost at the next change in the main renderer or the UI.
- If the UI and a component change state at the same moment, they can differ until the next change.
- Reloading the main renderer resets inputs.
- Switching the main renderer by hand isn't a finished feature.

## Slices

The rest of this document describes how things are. This list is only a proposal and is subject to change. Each slice gets its own short plan and PR.

| Slice                                          | Scenarios | When                        |
| ---------------------------------------------- | --------- | --------------------------- |
| Receive fixture state before the fixture loads | S2, S3    | First                       |
| Send inputs to renderers that open later       | S1        | Second, builds on the first |
| Selecting the open fixture again in Next.js    | S5        | Any time                    |
| Inputs panel after reloading the UI            | S7        | Any time                    |
| Inputs together with dark mode in Next.js      | S4        | To discuss                  |
| Props in renderers that open later             | S6        | Later                       |
| Global state, including the responsive preview | S8        | Later                       |

## Next.js test app

An app with `next`, `react-cosmos`, `react-cosmos-next` and `react-cosmos-dark-mode`, set up like in the [Next.js guide](../docs/pages/docs/getting-started/next.mdx). To test local code, run `npm pack` in each package after building and install the files. Use `next build` and `next start`, with `export const dynamic = 'force-dynamic'` in the Cosmos page, or `Slow` is only slow during the build.

```tsx
// Input.tsx
'use client';
export function Input() {
  const [name, setName] = useFixtureInput('name', 'default');
  return <button onClick={() => setName('inside')}>{name}</button>;
}

// Client.fixture.tsx
('use client');
export default () => <Input />;

// Fast.fixture.tsx
export default async () => <Input />;

// Slow.fixture.tsx
export default async () => {
  await new Promise(resolve => setTimeout(resolve, 600));
  return <Input />;
};
```

The decorator is `DarkMode` from `react-cosmos-dark-mode/DarkMode`, exported from a file with `'use client'`.
