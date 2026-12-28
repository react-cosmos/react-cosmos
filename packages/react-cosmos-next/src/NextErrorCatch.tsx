'use client';
import type React from 'react';
import { ErrorCatch } from 'react-cosmos-dom';

type NextError = Error & { digest?: string };

// Without this Next.js replaces the entire page when a fixture fails, which
// disconnects the renderer from the Cosmos UI
export class NextErrorCatch extends ErrorCatch {
  componentDidCatch(error: NextError, info: { componentStack: string }) {
    // Let Next.js handle redirects and not found pages
    if (error.digest?.startsWith('NEXT_')) throw error;

    super.componentDidCatch(error, info);
  }

  // The server creates new children every time it renders the fixture. They
  // can't be compared by value because they can contain errors and promises.
  fixtureChanged(prevFixture: React.ReactNode) {
    return this.props.children !== prevFixture;
  }
}
