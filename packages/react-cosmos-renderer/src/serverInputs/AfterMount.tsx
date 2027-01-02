'use client';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';

// Effects don't run when a component fails on its first render. This allows
// inputs to be added to fixture state before the error of the fixture is thrown.
export function AfterMount({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? children : null;
}
