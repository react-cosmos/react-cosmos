// Next.js isn't installed in this repo. This file only makes the
// 'next/navigation' import resolvable in tests, which have to mock it.
export function useRouter() {
  throw new Error('next/navigation is not mocked');
}

export function useSearchParams() {
  throw new Error('next/navigation is not mocked');
}
