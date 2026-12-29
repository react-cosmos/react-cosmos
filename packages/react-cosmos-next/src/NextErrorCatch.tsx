'use client';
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
}

function isNotFoundError({ digest }: NextError) {
  return (
    digest === 'NEXT_HTTP_ERROR_FALLBACK;404' ||
    // Next.js 15.0 and older
    digest === 'NEXT_NOT_FOUND'
  );
}
