import type { RendererCoreContext } from './shared/index.js';
import { postUnselectFixtureRequest } from './shared/postRequest.js';
import { saveSharedInputs } from './shared/sharedInputs.js';

export function onRouterFixtureUnselect(context: RendererCoreContext) {
  context.setState(
    prevState => ({ ...saveSharedInputs(prevState), fixtureState: {} }),
    () => {
      const { connectedRendererIds } = context.getState();
      connectedRendererIds.forEach(rendererId => {
        postUnselectFixtureRequest(context, rendererId);
      });
    }
  );
}
