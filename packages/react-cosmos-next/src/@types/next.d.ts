declare module 'next/navigation' {
  export function usePathname(): string;
  export function useRouter(): {
    push(href: string): void;
    replace(href: string, options?: { scroll?: boolean }): void;
  };
  export function useSearchParams(): URLSearchParams;
}
