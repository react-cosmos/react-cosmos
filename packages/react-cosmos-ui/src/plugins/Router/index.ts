import type {
  FixtureId,
  FixtureParamValues,
  PlaygroundParams,
} from 'react-cosmos-core';
import { isEqual } from 'react-cosmos-core';
import type { PluginContext } from 'react-plugin';
import { createPlugin } from 'react-plugin';
import {
  getUrlParams,
  pushUrlParams,
  replaceUrlParams,
  subscribeToLocationChanges,
} from '../../shared/url.js';
import type { RouterSpec } from './spec.js';

type RouterContext = PluginContext<RouterSpec>;

let urlTimeoutId: number | undefined;

const { onLoad, register } = createPlugin<RouterSpec>({
  name: 'router',
  defaultConfig: {
    initialFixtureId: null,
  },
  initialState: {
    urlParams: {},
    sharedFixtureParams: {},
  },
  methods: {
    getSelectedFixtureId,
    selectFixture,
    unselectFixture,
    getFixtureParams,
    setFixtureParams,
    shareFixtureParams,
  },
});

onLoad(context => {
  const { getConfig, setState } = context;

  const urlParams = getUrlParams();
  setState(prevState => ({ ...prevState, urlParams }));

  const { initialFixtureId } = getConfig();
  if (initialFixtureId && !urlParams.fixture) {
    selectFixture(context, initialFixtureId);
  }

  const unsubscribe = subscribeToLocationChanges(
    (nextUrlParams: PlaygroundParams) => {
      const { fixture, fixtureParams } = context.getState().urlParams;
      const fixtureChanged = !isEqual(nextUrlParams.fixture, fixture);
      const paramsChanged = !isEqual(
        nextUrlParams.fixtureParams,
        fixtureParams
      );

      setState(
        prevState => ({ ...prevState, urlParams: nextUrlParams }),
        () => {
          if (fixtureChanged) {
            emitFixtureChangeEvent(context, true);
          } else if (paramsChanged) {
            context.emit('fixtureParamsChange');
          }
        }
      );
    }
  );
  return () => {
    unsubscribe();
    window.clearTimeout(urlTimeoutId);
  };
});

export { register };

if (process.env.NODE_ENV !== 'test') register();

function getSelectedFixtureId({ getState }: RouterContext) {
  return getState().urlParams.fixture || null;
}

function selectFixture(context: RouterContext, fixtureId: FixtureId) {
  const { sharedFixtureParams } = context.getState();
  // Selecting the same fixture again resets its params
  const fixtureChanged = !isEqual(fixtureId, getSelectedFixtureId(context));
  setUrlParams(
    context,
    withFixtureParams(
      { fixture: fixtureId },
      fixtureChanged ? sharedFixtureParams : {}
    )
  );
}

function unselectFixture(context: RouterContext) {
  setUrlParams(context, {});
}

function getFixtureParams({ getState }: RouterContext) {
  return getState().urlParams.fixtureParams ?? {};
}

function setFixtureParams(
  context: RouterContext,
  update: (prev: FixtureParamValues) => FixtureParamValues
) {
  context.setState(
    prevState => ({
      ...prevState,
      urlParams: withFixtureParams(
        prevState.urlParams,
        update(prevState.urlParams.fixtureParams ?? {})
      ),
    }),
    () => {
      context.emit('fixtureParamsChange');

      // Changing params doesn't create browser history entries. The URL is only
      // updated after the last change because browsers limit how often it can
      // change, which is easy to exceed by holding an arrow key in an input.
      window.clearTimeout(urlTimeoutId);
      urlTimeoutId = window.setTimeout(
        () => replaceUrlParams(context.getState().urlParams),
        300
      );
    }
  );
}

function shareFixtureParams(context: RouterContext, names: string[]) {
  const values = getFixtureParams(context);
  context.setState(prevState => {
    const sharedFixtureParams = { ...prevState.sharedFixtureParams };
    names.forEach(name => {
      if (name in values) sharedFixtureParams[name] = values[name];
      else delete sharedFixtureParams[name];
    });
    return { ...prevState, sharedFixtureParams };
  });
}

function withFixtureParams(
  { fixture }: PlaygroundParams,
  fixtureParams: FixtureParamValues
): PlaygroundParams {
  return Object.keys(fixtureParams).length > 0
    ? { fixture, fixtureParams }
    : { fixture };
}

function setUrlParams(context: RouterContext, nextUrlParams: PlaygroundParams) {
  const { urlParams } = context.getState();
  const fixtureChanged = !isEqual(nextUrlParams.fixture, urlParams.fixture);
  const urlParamsEqual = isEqual(nextUrlParams, urlParams);

  if (urlParamsEqual) {
    // Setting identical URL params can be considered a "reset" request, but
    // this will only re-render the fixture if the renderer implements an
    // auto-incrementing render key in its state
    emitFixtureChangeEvent(context, false);
  } else {
    const stateUpdater = (prevState: RouterSpec['state']) => ({
      ...prevState,
      urlParams: nextUrlParams,
    });
    context.setState(stateUpdater, () => {
      pushUrlParams(context.getState().urlParams);
      emitFixtureChangeEvent(context, fixtureChanged);
      if (!fixtureChanged) context.emit('fixtureParamsChange');
    });
  }
}

function emitFixtureChangeEvent(
  context: RouterContext,
  fixtureChanged: boolean
) {
  const fixtureId = getSelectedFixtureId(context);
  if (!fixtureId) {
    context.emit('fixtureUnselect');
  } else if (fixtureChanged) {
    context.emit('fixtureSelect', fixtureId);
  } else {
    context.emit('fixtureReselect', fixtureId);
  }
}
