import { createContext } from 'react';

export type NavigateOptions = { scroll?: boolean };

export type NavigationContextValue = {
  // True until the server responds and the URL changes
  navigating: boolean;
  navigate: (href: string, options?: NavigateOptions) => void;
};

export const NavigationContext = createContext<NavigationContextValue>({
  navigating: false,
  navigate: () => {},
});
