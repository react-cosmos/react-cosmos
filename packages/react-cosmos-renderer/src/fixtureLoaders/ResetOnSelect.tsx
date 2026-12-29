'use client';
import React from 'react';
import { RendererContext } from '../rendererConnect/RendererContext.js';

// Selecting the same server fixture again returns the same elements, which React
// updates without resetting their client state
export function ResetOnSelect({ children }: { children: React.ReactNode }) {
  const { selectedFixture } = React.useContext(RendererContext);
  return (
    <React.Fragment key={selectedFixture?.renderKey}>{children}</React.Fragment>
  );
}
