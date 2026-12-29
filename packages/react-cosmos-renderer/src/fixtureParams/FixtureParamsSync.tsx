'use client';
import React from 'react';
import type { FixtureId, FixtureParamsState } from 'react-cosmos-core';
import type { RendererContextValue } from '../rendererConnect/RendererContext.js';
import { RendererContext } from '../rendererConnect/RendererContext.js';

type Props = {
  children: React.ReactNode;
  fixtureId: FixtureId;
  declared: Promise<FixtureParamsState>;
};

export class FixtureParamsSync extends React.Component<Props> {
  static contextType = RendererContext;
  declare context: RendererContextValue;

  componentDidMount() {
    this.report();
  }

  componentDidUpdate({ declared }: Props) {
    if (declared !== this.props.declared) this.report();
  }

  // Catching the error is what makes React call the methods above when the
  // fixture fails, which can be caused by a param value that the user has to be
  // able to change. The decorators still handle the error.
  componentDidCatch(error: Error) {
    throw error;
  }

  async report() {
    const { rendererId, rendererConnect, setFixtureParams } = this.context;
    const { fixtureId } = this.props;
    const declaredParams = await this.props.declared;

    if (setFixtureParams) {
      rendererConnect.postMessage({
        type: 'declaredParamsChange',
        payload: { rendererId, fixtureId, declaredParams },
      });
      return;
    }

    const paramNames = Object.keys(declaredParams);
    if (paramNames.length > 0 && process.env.NODE_ENV === 'development')
      // Without this the Params panel would be missing for no apparent reason
      console.warn(
        `[Cosmos] Fixture params (${paramNames.join(', ')}) always have their default value. ` +
          `To change them in the Cosmos UI, set readSearchParams: true in nextCosmosPage. You can ignore this if you use a static export.`
      );
  }

  render() {
    return this.props.children;
  }
}
