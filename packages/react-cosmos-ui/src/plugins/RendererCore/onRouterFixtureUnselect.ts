import type { RendererCoreContext } from './shared/index.js';
import { postUnselectFixtureRequest } from './shared/postRequest.js';
import { saveSharedParams } from './shared/sharedParams.js';

export function onRouterFixtureUnselect(context: RendererCoreContext) {
  context.setState(
    prevState => ({ ...saveSharedParams(prevState), fixtureState: {} }),
    () => {
      const { connectedRendererIds } = context.getState();
      connectedRendererIds.forEach(rendererId => {
        postUnselectFixtureRequest(context, rendererId);
      });
    }
  );
}
