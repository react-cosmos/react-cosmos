'use client';
import React from 'react';

type Props = {
  children: React.ReactNode;
};
type State = {
  children: React.ReactNode;
  error: null | (Error & { digest?: string });
};

// Keeps the renderer connected when a fixture fails, so that the user can
// recover by changing a fixture param or by selecting another fixture
export class NextErrorCatch extends React.Component<Props, State> {
  state: State = { children: null, error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: State) {
    // The server creates new children every time it renders the fixture
    return props.children === state.children
      ? null
      : { children: props.children, error: null };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    // Let Next.js handle redirects and not found pages
    if (error.digest?.startsWith('NEXT_')) throw error;

    return (
      <>
        <h1>Ouch, something wrong!</h1>
        <pre>{error.message}</pre>
        <p>Check console for more info.</p>
      </>
    );
  }
}
