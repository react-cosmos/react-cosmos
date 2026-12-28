import { waitFor } from '@testing-library/react';
import React from 'react';
import {
  createPropsFixtureStateItem,
  createValues,
  removePropsFixtureStateItem,
  updatePropsFixtureStateItem,
  uuid,
} from 'react-cosmos-core';
import { HelloMessage } from '../testHelpers/components.js';
import { anyProps, getProps } from '../testHelpers/fixtureState.js';
import { testRenderer } from '../testHelpers/testRenderer.js';
import { wrapDefaultExport } from '../testHelpers/wrapDefaultExport.js';

const rendererId = uuid();
const fixtures = wrapDefaultExport({
  first: <HelloMessage name="Blanca" />,
});
const fixtureId = { path: 'first' };

testRenderer(
  'captures props',
  { rendererId, fixtures },
  async ({ rootText, selectFixture, fixtureStateChange }) => {
    selectFixture({ rendererId, fixtureId, fixtureState: {} });
    await waitFor(() => expect(rootText()).toBe('Hello Blanca'));
    await fixtureStateChange({
      rendererId,
      fixtureId,
      fixtureState: {
        props: [
          anyProps({
            componentName: 'HelloMessage',
            values: createValues({ name: 'Blanca' }),
          }),
        ],
      },
    });
  }
);

testRenderer(
  'overwrites prop',
  { rendererId, fixtures },
  async ({ rootText, selectFixture, setFixtureState, getLastFixtureState }) => {
    selectFixture({ rendererId, fixtureId, fixtureState: {} });
    const fixtureState = await getLastFixtureState();
    const propsFs = getProps(fixtureState);
    const [{ elementId }] = propsFs;
    setFixtureState({
      rendererId,
      fixtureId,
      fixtureState: {
        props: updatePropsFixtureStateItem({
          propsFs,
          elementId,
          values: createValues({ name: 'B' }),
        }),
      },
    });
    await waitFor(() => expect(rootText()).toBe('Hello B'));
  }
);

testRenderer(
  'removes prop',
  { rendererId, fixtures },
  async ({ rootText, selectFixture, setFixtureState, getLastFixtureState }) => {
    selectFixture({ rendererId, fixtureId, fixtureState: {} });
    const fixtureState = await getLastFixtureState();
    const propsFs = getProps(fixtureState);
    const [{ elementId }] = propsFs;
    setFixtureState({
      rendererId,
      fixtureId,
      fixtureState: {
        props: updatePropsFixtureStateItem({
          propsFs,
          elementId,
          values: {},
        }),
      },
    });
    await waitFor(() => expect(rootText()).toBe('Hello Stranger'));
  }
);

testRenderer(
  'clears props',
  { rendererId, fixtures },
  async ({
    rootText,
    selectFixture,
    setFixtureState,
    fixtureStateChange,
    getLastFixtureState,
  }) => {
    selectFixture({ rendererId, fixtureId, fixtureState: {} });
    const fixtureState = await getLastFixtureState();
    const propsFs = getProps(fixtureState);
    const [{ elementId }] = propsFs;
    setFixtureState({
      rendererId,
      fixtureId,
      fixtureState: {
        props: updatePropsFixtureStateItem({
          propsFs,
          elementId,
          values: createValues({ name: 'B' }),
        }),
      },
    });
    await waitFor(() => expect(rootText()).toBe('Hello B'));
    setFixtureState({
      rendererId,
      fixtureId,
      fixtureState: {
        props: removePropsFixtureStateItem(propsFs, elementId),
      },
    });
    await waitFor(() => expect(rootText()).toBe('Hello Blanca'));
    // After the props are removed from the fixture state, the original
    // props are added back through a fixtureStateChange message
    await fixtureStateChange({
      rendererId,
      fixtureId,
      fixtureState: {
        props: [
          anyProps({
            componentName: 'HelloMessage',
            values: createValues({ name: 'Blanca' }),
          }),
        ],
      },
    });
  }
);

testRenderer(
  'overwrites fixture state on fixture change',
  { rendererId, fixtures },
  async ({
    rootText,
    update,
    selectFixture,
    setFixtureState,
    fixtureStateChange,
    getLastFixtureState,
  }) => {
    selectFixture({ rendererId, fixtureId, fixtureState: {} });
    const fixtureState = await getLastFixtureState();
    const propsFs = getProps(fixtureState);
    const [{ elementId }] = propsFs;
    setFixtureState({
      rendererId,
      fixtureId,
      fixtureState: {
        props: updatePropsFixtureStateItem({
          propsFs,
          elementId,
          values: createValues({ name: 'B' }),
        }),
      },
    });
    await waitFor(() => expect(rootText()).toBe('Hello B'));
    update({
      rendererId,
      fixtures: wrapDefaultExport({
        first: <HelloMessage name="Benjamin" />,
      }),
    });
    await fixtureStateChange({
      rendererId,
      fixtureId,
      fixtureState: {
        props: [
          anyProps({
            componentName: 'HelloMessage',
            values: createValues({ name: 'Benjamin' }),
          }),
        ],
      },
    });
    await waitFor(() => expect(rootText()).toBe('Hello Benjamin'));
  }
);

const renderedNames: string[] = [];
function NameLogger({ name }: { name: string }) {
  renderedNames.push(name);
  return <>{name}</>;
}

testRenderer(
  'does not render outdated props on fixture change',
  {
    rendererId,
    fixtures: wrapDefaultExport({ first: <NameLogger name="A" /> }),
  },
  async ({ rootText, update, selectFixture, getLastFixtureState }) => {
    selectFixture({ rendererId, fixtureId, fixtureState: {} });
    await getLastFixtureState();
    renderedNames.length = 0;
    update({
      rendererId,
      fixtures: wrapDefaultExport({ first: <NameLogger name="B" /> }),
    });
    await waitFor(() => expect(rootText()).toBe('B'));
    expect(renderedNames).not.toContain('A');
  }
);

// This is what allows a fixture to recover from props that made it crash
testRenderer(
  'does not render outdated props on mount',
  {
    rendererId,
    fixtures: wrapDefaultExport({ first: <NameLogger name="B" /> }),
  },
  async ({ rootText, selectFixture }) => {
    renderedNames.length = 0;
    selectFixture({
      rendererId,
      fixtureId,
      fixtureState: {
        props: createPropsFixtureStateItem({
          propsFs: undefined,
          elementId: { decoratorId: 'root', elPath: '' },
          values: createValues({ name: 'A' }),
          componentName: 'NameLogger',
        }),
      },
    });
    await waitFor(() => expect(rootText()).toBe('B'));
    expect(renderedNames).not.toContain('A');
  }
);

testRenderer(
  'clears fixture state for removed fixture element',
  { rendererId, fixtures },
  async ({ rootText, update, selectFixture, fixtureStateChange }) => {
    selectFixture({ rendererId, fixtureId, fixtureState: {} });
    await fixtureStateChange({
      rendererId,
      fixtureId,
      fixtureState: {
        props: [
          anyProps({
            componentName: 'HelloMessage',
            values: createValues({ name: 'Blanca' }),
          }),
        ],
      },
    });
    update({
      rendererId,
      fixtures: wrapDefaultExport({
        // HelloMessage element from fixture is gone, and so should the
        // fixture state related to it.
        first: 'Hello all',
      }),
    });
    await waitFor(() => expect(rootText()).toBe('Hello all'));
    await fixtureStateChange({
      rendererId,
      fixtureId,
      fixtureState: {
        props: [],
      },
    });
  }
);
