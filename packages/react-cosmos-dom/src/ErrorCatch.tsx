import React from 'react';
import type { DecoratorProps } from 'react-cosmos-core';
import { isEqual } from 'react-cosmos-core';
import type { FixtureContextValue } from 'react-cosmos-renderer/client';
import { FixtureContext } from 'react-cosmos-renderer/client';

type State = {
  error: null | string;
};

export class ErrorCatch extends React.Component<DecoratorProps, State> {
  declare context: FixtureContextValue;
  static contextType = FixtureContext;

  declare prevContext: FixtureContextValue | null;
  static prevContext = null;

  state: State = {
    error: null,
  };

  // Without this method React skips the error boundary when it fails again while
  // other updates are pending, and the error replaces the entire page
  static getDerivedStateFromError(): State {
    // Replaced with the details before the browser paints
    return { error: 'Unknown error' };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    this.setState({
      error: `${error.message}\n${info.componentStack}`,
    });
  }

  componentDidMount() {
    this.prevContext = this.context;
  }

  componentDidUpdate(prevProps: DecoratorProps) {
    // A change in fixture (children) or fixture state signifies that the
    // problem that caused the current error might've been solved. If the error
    // persists, it will organically trigger the error state again in the next
    // update
    if (
      this.state.error &&
      (this.props.children !== prevProps.children ||
        fixtureStateChanged(
          this.context.fixtureState,
          this.prevContext?.fixtureState
        ))
    ) {
      // The conditions above prevent an update loop
      // eslint-disable-next-line react/no-did-update-set-state
      this.setState({ error: null });
    }

    this.prevContext = this.context;
  }

  render() {
    return this.state.error
      ? this.renderError(this.state.error)
      : this.props.children;
  }

  renderError(error: string) {
    return (
      <>
        <h1>Ouch, something wrong!</h1>
        <pre>{error}</pre>
        <p>Check console for more info.</p>
      </>
    );
  }
}

// Server inputs can't solve a problem until the server renders the fixture again,
// which also changes the children
function fixtureStateChanged(fS1: object, fS2?: object) {
  return !isEqual(
    { ...fS1, serverInputs: null },
    { ...fS2, serverInputs: null }
  );
}
