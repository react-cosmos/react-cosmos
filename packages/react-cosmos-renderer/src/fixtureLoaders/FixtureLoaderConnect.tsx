import type { ReactNode } from 'react';
import React, { useMemo } from 'react';
import type { FixtureId, UserModuleWrappers } from 'react-cosmos-core';
import { DelayRender, getFixtureListFromWrappers } from 'react-cosmos-core';
import { RendererSync } from './RendererSync.js';

type Props = {
  moduleWrappers: UserModuleWrappers;
  // Receiving the fixture selection as a prop instead of reading it from the
  // RendererContext enables using this component on the server, in which case
  // the selected fixture is read from server-side URL params.
  selectedFixtureId: FixtureId | null;
  renderMessage: (msg: string) => ReactNode;
  renderFixtureModule: (fixtureId: FixtureId) => ReactNode;
};
export function FixtureLoaderConnect({
  moduleWrappers,
  selectedFixtureId,
  renderMessage,
  renderFixtureModule,
}: Props) {
  const fixtures = useMemo(
    () => getFixtureListFromWrappers(moduleWrappers),
    [moduleWrappers]
  );

  function renderInner() {
    if (!selectedFixtureId) {
      return (
        <DelayRender delay={500}>
          {renderMessage('No fixture selected.')}
        </DelayRender>
      );
    }

    if (!fixtures[selectedFixtureId.path]) {
      return renderMessage(`Fixture path not found: ${selectedFixtureId.path}`);
    }

    return renderFixtureModule(selectedFixtureId);
  }

  return <RendererSync fixtures={fixtures}>{renderInner()}</RendererSync>;
}
