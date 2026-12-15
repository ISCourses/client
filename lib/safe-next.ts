// The page to return to after logging in or signing up, from ?next=. Only paths on this site.
export function safeNext(value: string | null | undefined): string | null {
  if (!value) return null
  return value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : null
}

// ?next=... read from the current address
export function nextFromLocation(): string | null {
  if (typeof window === 'undefined') return null
  return safeNext(new URLSearchParams(window.location.search).get('next'))
}

// "&next=..." to pass the return page along, or ''
export function nextParam(next: string | null): string {
  return next ? `&next=${encodeURIComponent(next)}` : ''
}
