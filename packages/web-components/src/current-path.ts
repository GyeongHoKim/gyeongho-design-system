/**
 * Strip the query, hash and trailing slashes so paths compare cleanly. A hash- or
 * query-only href (`#`, `#section`, `?tab=x`) has no path to compare and returns
 * `null`, so it never matches the current page.
 */
export function normalizePath(path: string): string | null {
  // String scans instead of `/[?#].*$/` and `/\/+$/`, which backtrack
  // polynomially on long runs of `#`, `?` or `/` (GHD-73).
  const cut = path.search(/[?#]/);
  const bare = cut === -1 ? path : path.slice(0, cut);
  if (bare === '') {
    return null;
  }
  let end = bare.length;
  while (end > 0 && bare[end - 1] === '/') {
    end--;
  }
  return bare.slice(0, end) || '/';
}

/**
 * `current` is `null` once the `current` attribute is removed, because Lit's
 * String converter passes the missing attribute through as `null`.
 */
function normalizeCurrent(current: string | null): string | null {
  return current === null ? null : normalizePath(current);
}

/** Whether `href` points at the `current` page. */
export function isExactCurrent(current: string | null, href: string): boolean {
  const cur = normalizeCurrent(current);
  return cur !== null && cur === normalizePath(href);
}

/** Whether the `current` page is `href` or sits below it (`/docs` holds `/docs/intro`). */
export function containsCurrent(current: string | null, href: string): boolean {
  const cur = normalizeCurrent(current);
  const base = normalizePath(href);
  if (cur === null || base === null) {
    return false;
  }
  return cur === base || cur.startsWith(`${base}/`);
}
