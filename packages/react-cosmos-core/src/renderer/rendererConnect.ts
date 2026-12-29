import type {
  FixtureParamsState,
  FixtureParamValues,
} from '../fixtureState/fixtureParams.js';
import type { FixtureState } from '../fixtureState/types.js';
import type {
  NotificationItem,
  TimedNotificationItem,
} from '../playground/notifications.js';
import type {
  FixtureId,
  FixtureList,
  FixtureListItem,
} from '../userModules/fixtureTypes.js';

// FYI: Renderer ids are self assigned in remote environments, so uniqueness
// cannot be established by consensus
export type RendererId = string;

export type PingRenderersRequest = {
  type: 'pingRenderers';
};

export type ReloadRendererRequest = {
  type: 'reloadRenderer';
  payload: {
    rendererId: RendererId;
  };
};

export type SelectFixtureRequest = {
  type: 'selectFixture';
  payload: {
    rendererId: RendererId;
    fixtureId: FixtureId;
    fixtureState: FixtureState;
    // Missing when connected to a Cosmos UI older than this renderer
    fixtureParams?: FixtureParamValues;
  };
};

export type UnselectFixtureRequest = {
  type: 'unselectFixture';
  payload: {
    rendererId: RendererId;
  };
};

export type SetFixtureStateRequest = {
  type: 'setFixtureState';
  payload: {
    rendererId: RendererId;
    // The fixture ID is sent alongside the fixture state change to ensure
    // that the fixture state is only paired with its corresponding fixture
    fixtureId: FixtureId;
    fixtureState: FixtureState;
  };
};

// Unlike fixture state, which lives in the renderer client, fixture params are
// inputs for rendering the fixture on the server
export type SetFixtureParamsRequest = {
  type: 'setFixtureParams';
  payload: {
    rendererId: RendererId;
    fixtureId: FixtureId;
    fixtureParams: FixtureParamValues;
  };
};

export type RendererRequest =
  | PingRenderersRequest
  | ReloadRendererRequest
  | SelectFixtureRequest
  | UnselectFixtureRequest
  | SetFixtureStateRequest
  | SetFixtureParamsRequest;

export type RendererReadyResponse = {
  type: 'rendererReady';
  payload: {
    rendererId: RendererId;
    selectedFixtureId?: FixtureId | null;
  };
};

export type RendererErrorResponse = {
  type: 'rendererError';
  payload: {
    rendererId: RendererId;
  };
};

export type FixtureListUpdateResponse = {
  type: 'fixtureListUpdate';
  payload: {
    rendererId: RendererId;
    fixtures: FixtureList;
  };
};

export type FixtureLoadedResponse = {
  type: 'fixtureLoaded';
  payload: {
    rendererId: RendererId;
    fixture: FixtureListItem;
    fixtureOptions: {};
  };
};

export type FixtureChangeResponse = {
  type: 'fixtureChange';
  payload: {
    rendererId: RendererId;
    fixtureId: FixtureId;
  };
};

// Caused by an organic state change inside the renderer. Also dispatched
// after a fixtureSelect request, when rendering stateful components, as their
// initial state is read.
export type FixtureStateChangeResponse = {
  type: 'fixtureStateChange';
  payload: {
    rendererId: RendererId;
    // The fixture ID is sent alongside the fixture state to ensure that the
    // fixture state is only paired with its corresponding fixture
    fixtureId: FixtureId;
    // Entire fixture state is included
    fixtureState: FixtureState;
  };
};

// Sent after each server render with the params declared by the fixture
export type DeclaredParamsChangeResponse = {
  type: 'declaredParamsChange';
  payload: {
    rendererId: RendererId;
    fixtureId: FixtureId;
    declaredParams: FixtureParamsState;
  };
};

// Sent when a fixture wants to change its own params. The Cosmos UI owns the
// param values, so it's the one to apply the change and update all renderers.
export type UpdateFixtureParamsResponse = {
  type: 'updateFixtureParams';
  payload: {
    rendererId: RendererId;
    fixtureId: FixtureId;
    // Only includes the changed values
    fixtureParams: FixtureParamValues;
  };
};

export type PlaygroundCommandResponse = {
  type: 'playgroundCommand';
  payload: {
    command: string;
  };
};

export type PushStickyNotificationResponse = {
  type: 'pushStickyNotification';
  payload: {
    rendererId: RendererId;
    fixtureId: FixtureId;
    notification: NotificationItem;
  };
};

export type RemoveStickyNotificationResponse = {
  type: 'removeStickyNotification';
  payload: {
    rendererId: RendererId;
    fixtureId: FixtureId;
    notificationId: string;
  };
};

export type PushTimedNotificationResponse = {
  type: 'pushTimedNotification';
  payload: {
    rendererId: RendererId;
    fixtureId: FixtureId;
    notification: TimedNotificationItem;
  };
};

export type RendererResponse =
  | RendererReadyResponse
  | RendererErrorResponse
  | FixtureLoadedResponse
  | FixtureListUpdateResponse
  | FixtureChangeResponse
  | FixtureStateChangeResponse
  | DeclaredParamsChangeResponse
  | UpdateFixtureParamsResponse
  | PlaygroundCommandResponse
  | PushStickyNotificationResponse
  | RemoveStickyNotificationResponse
  | PushTimedNotificationResponse;

export type RendererConnect<
  Request = RendererRequest,
  Response = RendererResponse,
> = {
  postMessage: (msg: Response) => unknown;
  onMessage(handler: (msg: Request) => unknown): () => void;
};
