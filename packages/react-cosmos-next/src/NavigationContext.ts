import { createContext } from 'react';

export type NavigationContextValue = {
  // True until the server responds and the URL changes
  navigating: boolean;
  // Keeps the scroll position, for changes to the current fixture
  replaceUrl: (href: string) => void;
};

export const NavigationContext = createContext<NavigationContextValue>({
  navigating: false,
  replaceUrl: () => {},
});
