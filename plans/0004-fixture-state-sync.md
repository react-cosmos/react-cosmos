# Fixture state sync

What's wrong with how the Cosmos UI and its renderers share fixture state, and how to reproduce it. Solutions are planned separately, in [slices](#slices). This is one of the follow-ups of [Server inputs](0003-server-inputs.md#follow-ups).

## Summary

- The renderer handles _which fixture_ is selected at its root, but _the state of that fixture_ only once the fixture has loaded. **State that arrives before that is lost.** This is the central problem.
- **The UI doesn't always send what it has.** A renderer that opens with the right fixture only gets global state (values that a UI plugin sets for every fixture, like dark mode), not the inputs.
- Smaller, separate problems involve global state and props.

The **primary renderer** leads and the others follow. It's normally the iframe in the UI, or the first renderer to connect if there's no iframe. The others are **remote renderers**: full screen windows, which stay on one fixture, and pages opened with "Copy remote renderer URL", which start blank and follow the selection.

Changing fixture state in the primary renderer or in the UI should show up in every renderer that has the fixture open. That's inputs, props and class state, but not `useState`. [Server inputs](0003-server-inputs.md) are also part of fixture state. Below, "the next change" means the next one of these.

## Scenarios

All were reproduced in Chromium.

| #   | Scenario                                        | Where                                  |
| --- | ----------------------------------------------- | -------------------------------------- |
| S1  | A renderer opens later and shows default inputs | All                                    |
| S2  | A change is lost while a fixture loads          | Lazy fixtures, or slow ones in Next.js |
| S3  | Dark mode is missing on some fixtures           | All, dark mode plugin                  |
| S4  | Inputs are missing from the panel               | Next.js, dark mode plugin              |
| S5  | A renderer opens later and shows original props | All                                    |
| S6  | The panel is empty after reloading the UI       | No iframe, e.g. React Native           |
| S7  | A window on another fixture ignores dark mode   | Full screen, dark mode plugin          |

S1, S2, S5 and S6 use the Vite example: run `npm start` in `examples/vite`. The others need the [Next.js app](#nextjs-test-app).

**S1. Default inputs in a renderer that opens later**

1. Select `CounterButton` and click the button twice.
2. Open it in full screen.

Expected 2, shows 0 until the next change. The same happens in any remote renderer whose URL already has the selected fixture, also when reloading it.

A remote that starts blank works in Vite, but not in Next.js. Class state behaves like inputs. Server inputs too, until [their own follow-up](0003-server-inputs.md#input-values-in-new-windows) puts them in the URL.

**S2. Change lost while a fixture loads**

1. Add `await new Promise(r => setTimeout(r, 3000));` at the top of `CounterButton.fixture.tsx`, then run `npm start -- --lazy`.
2. Select `CounterButton`, wait for it to load and click the button once.
3. Open a remote renderer. After the UI shows "Renderer connected", but while the remote is still blank, click the button in the primary renderer again.

Expected 2 in the remote, shows 1 until the next change.

**S3. Dark mode missing on some fixtures**

1. Select `Client`, turn dark mode on in the toolbar, then select `Slow`.

Expected the `dark` class on the `<html>` of the renderer, but it's missing. It stays missing after the next change, until dark mode is toggled off and on.

In Vite, the first fixture selected from the home screen misses it too, if dark mode was already on and the renderer had already connected. It doesn't have to be a slow one. To test this in the Vite example, add the plugin and its decorator like in the [Next.js app](#nextjs-test-app), and add `optimizeDeps: { exclude: ['react-cosmos-dark-mode'] }` to `vite.config.js`.

**S4. Inputs missing from the panel**

1. Select `Client` or `Fast`.

Expected `name` in the inputs panel, but it's missing until the component changes it. **Dark mode can be on or off,** because the plugin always sets global state.

**S5. Original props in a renderer that opens later**

1. Select `WelcomeMessage` and change the `name` prop to `Bob`.
2. Open it in full screen, or in a remote.

Expected `Hi Bob!`, shows `Hi Maggie!` until the next change. This is the `props` fixture state, read from the elements a fixture renders, not `useFixtureInput`.

**S6. Empty panel after reloading the UI**

1. Block `renderer.html` in the dev tools of the UI tab, so there's no iframe, and reload.
2. Open a remote renderer, select `CounterButton` and click the button.
3. Reload the UI.

Expected `count` in the inputs panel, but it's missing until the component changes it. Props and class state are missing too.

If the next change comes from the UI instead, like toggling the responsive preview, **the renderer loses its inputs** and shows 0.

Without an iframe, opening a second UI tab does the same to the first tab.

**S7. Window on another fixture ignores dark mode**

1. Select `Client`, turn dark mode on in the toolbar and open it in full screen.
2. Select `Fast` in the UI and turn dark mode off.

Expected no `dark` class in the window, but it stays. The other way around, with dark mode on, reloading the window loses it.

## How the renderer works

```mermaid
flowchart TB
  subgraph root [Always there]
    provider["RendererProvider<br/>selected fixture, connection"]
    sync["RendererSync<br/>tells the UI it's ready<br/>receives fixture selection"]
  end
  subgraph gap [Takes time when lazy or in Next.js]
    loader["Module loader<br/>lazy import, server render, hydration"]
  end
  subgraph loaded [Only after the fixture loads]
    fixture["FixtureProvider<br/>owns fixture state<br/>receives and reports it"]
    decorators["Decorators<br/>e.g. dark mode"]
    capture["FixtureCapture<br/>props and class state"]
    user["User's fixture<br/>useFixtureInput, useFixtureState"]
  end
  provider --> sync --> loader --> fixture --> decorators --> capture --> user
```

| Layer              | Responsible for                                                                             | Owns                                         |
| ------------------ | ------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Renderer connect   | Moving messages: `postMessage`, WebSocket or functions on `window`                          | The connection                               |
| `RendererProvider` | Making the selection and connection available, resetting a fixture when it's selected again | Names found in lazy fixtures, the render key |
| `RendererSync`     | Connecting, the fixture list, receiving a selection (ignored in full screen windows)        | Nothing, but passes selections up            |
| Module loader      | Turning a fixture path into modules: static, lazy or on the server                          | Imported modules                             |
| `FixtureModule`    | Picking the export                                                                          | Nothing                                      |
| `FixtureProvider`  | Fixture state: holding, receiving, reporting it, and the React `key` that resets a fixture  | **Fixture state**                            |
| `FixtureCapture`   | Copying props and class state to fixture state and back                                     | Previous elements, initial class state       |

The selected fixture is React state in `StatefulRendererProvider`. In Next.js it comes from the page URL instead, so selecting a fixture navigates to another page and the whole renderer mounts again. Selecting the open fixture again only resets the fixture.

On the other side, `RendererCore` in the UI keeps a copy of the selected fixture's state, updated by the primary renderer and by the UI's own controls. Global state is kept separately, but also written into that copy.

### Selecting a fixture

Outside Next.js this works, because the state travels with the selection:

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

This is every full screen window, every remote with the selected fixture in its URL, and every selection in Next.js. The UI answers only with global state, if there is any. With a lazy or slow fixture, even that comes too early:

```mermaid
sequenceDiagram
  participant UI
  participant Root as RendererSync
  participant Fixture as FixtureProvider
  Root->>UI: rendererReady
  UI--xRoot: setFixtureState (global state only, nobody receives it)
  Note over Root,Fixture: Fixture loads
  Fixture->>UI: fixtureStateChange (without it)
```

## Where it breaks

| Cause                                                                                                           | Code                                                                              | Scenarios          |
| --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------ |
| Fixture state is only received after the fixture loads                                                          | `FixtureProvider.tsx:105`                                                         | S2, S3             |
| The UI only sends global state to a renderer that has the right fixture                                         | `receiveResponse/rendererReady.ts:53`                                             | S1, S5             |
| In Next.js a selection opens another page, and the state sent with it is lost                                   | `NextRendererProvider.tsx:47`                                                     | S1, S3             |
| The global state sent to a new renderer replaces its whole fixture state                                        | `receiveResponse/rendererReady.ts:53`, `FixtureProvider.tsx:113`                  | S4                 |
| Props from the source code win when a fixture mounts                                                            | `FixtureCapture/props/index.ts:80`                                                | S5                 |
| After a reload, the UI asks renderers to announce themselves, but `RendererSync` answers without fixture state  | `RendererSync.tsx:51`                                                             | S6                 |
| The UI resets its copy to global state whenever the primary renderer announces itself, even if it didn't reload | `receiveResponse/rendererReady.ts:31`                                             | S6 (second UI tab) |
| Global state is sent for one fixture only, and full screen windows ignore the selection it comes with           | `RendererCore/setGlobalFixtureState.ts:20`, `receiveResponse/rendererReady.ts:41` | S7                 |

S1 would have another cause once the UI sends the inputs: with a lazy or slow fixture, they'd arrive too early.

S3 in Vite: the plugin only sets dark mode once a fixture is selected, so it's sent right after the selection, before the fixture can receive it.

S4 lasts because the renderer reports its shortened state back to the UI, and an input only adds itself to fixture state when it mounts or its default value changes.

S5 is a known trade-off from [#1614](https://github.com/react-cosmos/react-cosmos/pull/1614). When a fixture mounts, `FixtureCapture` can't tell if it's the first time or a hot reload, and hot reload has to show the edited source. `fixtureSelectWithState.tsx` has a skipped test for it.

### Why state lives below the loader

Until May 2023, the selected fixture and its state were stored together at the root, also in lazy mode. [#1471](https://github.com/react-cosmos/react-cosmos/pull/1471) moved the state into `FixtureProvider` to support Server Components, where the selection comes from the server as a prop.

It follows a React principle: the fixture ID is a prop, its state lives below it, and a `key` made from the ID and a render key resets that state. So state can't belong to another fixture. The trouble is that `FixtureProvider` is also below the loader.

## Rules to keep

- **Every message replaces the whole state, so the sender has to know all of it.** The next change then repairs any mismatch. S3, S4 and S6 break this by accident: one side sends its state before it knows everything, and erases what the other side had.
- **A renderer never waits for the UI.** Any renderer URL can be opened without the UI, e.g. for visual tests.
- **Fixture state can't belong to another fixture.**
- **Existing APIs keep working,** including `react-cosmos-dark-mode`.
- **[Server inputs](0003-server-inputs.md) keep working.** Changing one renders the fixture again on the server, and that must not make the UI send its state again. Otherwise it would undo changes made inside a full screen window, like sorting a table.

## Known limits

- A change made in any other renderer than the primary one stays there, and is lost at the next change.
- If the UI and a component change state at the same moment, they can differ until the next change.
- Reloading the primary renderer resets client inputs. Server inputs stay if the page itself reloads, because its URL has them.
- Switching the primary renderer by hand isn't a finished feature.
- In a static export, only the iframe is connected to the UI. Full screen windows never sync.
- Two UI tabs control the same remote renderers and override each other.
- React Native devices share one renderer ID, so two of them don't sync with each other.
- In Next.js, selecting the open fixture again resets it before the server sends its new output. Component state that starts from a server prop gets the previous value.
- If a fixture disappears and comes back without being selected again, like when its export is renamed and renamed back, it starts with the global state from its last selection. Dark mode can be on again after it was turned off.

## Slices

Unlike everything above, this list is only a proposal and is subject to change. Each slice is a separate PR that updates this plan, and shouldn't break any other scenario. They're part of the [follow-ups of server inputs](0003-server-inputs.md#follow-ups), in this order.

The first slice also has to make the UI keep global state in its copy when a fixture is selected (`RendererCore/onRouterFixtureSelect.ts:10` clears it). Otherwise, toggling the responsive preview while a fixture loads would remove dark mode. Today that message is lost, which hides the problem.

| Slice                                          | Scenarios                    | Depends on                            |
| ---------------------------------------------- | ---------------------------- | ------------------------------------- |
| Receive fixture state before the fixture loads | S2, S3                       |                                       |
| Inputs together with global state              | S4, S6 when a plugin sets it |                                       |
| Send inputs to renderers that open later       | S1                           | The first, for lazy and slow fixtures |
| Panel after reloading the UI                   | S6                           |                                       |
| Global state on other fixtures                 | S7                           | What we decide for S4                 |
| Props in renderers that open later             | S5                           | Sending inputs (S1)                   |

S4 comes before S1 because both change the same reply in `rendererReady.ts`, and because S4 hides inputs in the test app, which always has the dark mode plugin.

**To decide:**

- **Before the first slice:** who combines global state with the renderer's own state? It decides how S4 is solved, but also where the first slice keeps state. Recommended: the renderer.
- **Before S1:** which values win in a full screen window, the ones in its URL or the ones in the UI? Sending the UI's inputs to a window that opens later would replace bookmarked values of server inputs right away. Today that happens at the next change.
- **Before S5:** how to tell the first mount of a fixture from a hot reload?

**`fixtureLoaded` isn't a safe signal for sending state.** In Next.js, every change of a server input sends it again, because each server render creates new objects. Sending state each time would undo changes made inside the renderer.

[#1826](https://github.com/react-cosmos/react-cosmos/pull/1826) is a closed first attempt at S1. Its tests for renderers that connect late are a good start for that slice. It sends state after `fixtureLoaded`, and has to skip repeated ones for the reason above.

## Next.js test app

Set up an app like in the [Next.js guide](../docs/pages/docs/getting-started/next.mdx), then:

1. Install `react-cosmos-dark-mode` and add it to `plugins` in `cosmos.config.json`.
2. To test local code, build, run `npm pack` in `react-cosmos` and in its `-core`, `-dom`, `-next`, `-renderer` and `-ui` packages, and install all the files together.
3. Add the files below to `src`.
4. Run Cosmos first and keep it running, because it generates the imports that Next.js needs.
5. Run `next dev`, or `next build` and `next start`. For a build, add `export const dynamic = 'force-dynamic'` to the Cosmos page, or `Slow` is only slow during the build.

`cosmos.decorator.tsx`

```tsx
'use client';
export { DarkMode as default } from 'react-cosmos-dark-mode/DarkMode';
```

`Input.tsx`

```tsx
'use client';
import { useFixtureInput } from 'react-cosmos/client';

export function Input() {
  const [name, setName] = useFixtureInput('name', 'default');
  return <button onClick={() => setName('inside')}>{name}</button>;
}
```

`Client.fixture.tsx`

```tsx
'use client';
import { Input } from './Input';

export default () => <Input />;
```

`Fast.fixture.tsx`

```tsx
import { Input } from './Input';

export default async () => <Input />;
```

`Slow.fixture.tsx`

```tsx
import { Input } from './Input';

export default async () => {
  await new Promise(resolve => setTimeout(resolve, 600));
  return <Input />;
};
```
