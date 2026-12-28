import { render, screen } from '@testing-library/react';
import React from 'react';
import { NextErrorCatch } from './NextErrorCatch.js';

function Throw({ error }: { error: Error }): React.ReactNode {
  throw error;
}

// React and jsdom report caught errors, which are expected here
const onWindowError = (e: ErrorEvent) => e.preventDefault();

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  window.addEventListener('error', onWindowError);
});

afterEach(() => {
  vi.restoreAllMocks();
  window.removeEventListener('error', onWindowError);
});

it('shows the error and recovers when the fixture renders again', () => {
  const { rerender } = render(
    <NextErrorCatch>
      <Throw error={new Error('No data for 2019')} />
    </NextErrorCatch>
  );
  expect(screen.getByText('No data for 2019')).toBeInTheDocument();

  rerender(
    <NextErrorCatch>
      <p>Data for 2020</p>
    </NextErrorCatch>
  );
  expect(screen.getByText('Data for 2020')).toBeInTheDocument();
  expect(screen.queryByText('No data for 2019')).toBeNull();
});

it('leaves Next.js errors to Next.js', () => {
  const error = Object.assign(new Error('redirect'), {
    digest: 'NEXT_REDIRECT;replace;/login;307;',
  });
  expect(() =>
    render(
      <NextErrorCatch>
        <Throw error={error} />
      </NextErrorCatch>
    )
  ).toThrow('redirect');
});
