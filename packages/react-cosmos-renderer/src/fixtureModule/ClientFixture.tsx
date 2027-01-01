import React from 'react';
import type { ReactFixture } from 'react-cosmos-core';
import { FixtureCapture } from '../fixture/FixtureCapture/FixtureCapture.js';
import { createFixtureNode } from './createFixtureNode.js';

// Renders fixtures loaded on the client. The counterpart of ServerFixture.
export function ClientFixture({ fixture }: { fixture: ReactFixture }) {
  return (
    <FixtureCapture decoratorId="root">
      {createFixtureNode(fixture)}
    </FixtureCapture>
  );
}
ClientFixture.cosmosCapture = false;
