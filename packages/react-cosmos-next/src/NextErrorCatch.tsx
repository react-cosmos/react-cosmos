'use client';
import type React from 'react';
import { ErrorCatch } from 'react-cosmos-dom';

type NextError = Error & { digest?: string };

// Without this Next.js replaces the entire page when a fixture fails, which
// disconnects the renderer from the Cosmos UI
export class NextErrorCatch extends ErrorCatch {
  componentDidCatch(error: NextError, info: { componentStack: string }) {
    // Let Next.js handle redirects
    if (error.digest?.startsWith('NEXT_REDIRECT')) throw error;

    super.componentDidCatch(
      isNotFoundError(error) ? new Error('Fixture called notFound()') : error,
      info
    );
  }

  // The server creates new children every time it renders the fixture. They
  // can't be compared by value because they can contain errors and promises.
  fixtureChanged(prevFixture: React.ReactNode) {
    return this.props.children !== prevFixture;
  }
}

function isNotFoundError({ digest }: NextError) {
  return (
    digest === 'NEXT_HTTP_ERROR_FALLBACK;404' ||
    // Next.js 14 and older
    digest === 'NEXT_NOT_FOUND'
  );
}
