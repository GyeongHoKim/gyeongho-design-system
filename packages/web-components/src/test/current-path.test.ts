import { describe, expect, it } from 'vitest';
import { containsCurrent, isExactCurrent, normalizePath } from '../current-path.js';

describe('normalizePath', () => {
  it('drops the query, hash and trailing slashes', () => {
    expect(normalizePath('/docs/intro/?tab=1#top')).toBe('/docs/intro');
    expect(normalizePath('/docs///')).toBe('/docs');
  });

  it('keeps the root as a single slash', () => {
    expect(normalizePath('/')).toBe('/');
    expect(normalizePath('//')).toBe('/');
    expect(normalizePath('/#top')).toBe('/');
  });

  it('returns null for an empty path or an href with only a hash or query', () => {
    for (const href of ['', '#', '#section', '?tab=x', '?a=1#b']) {
      expect(normalizePath(href)).toBeNull();
    }
  });

  it('handles long runs of # and / quickly', () => {
    const start = performance.now();
    expect(normalizePath(`/a${'/'.repeat(50_000)}`)).toBe('/a');
    expect(normalizePath(`/a${'#'.repeat(50_000)}`)).toBe('/a');
    expect(performance.now() - start).toBeLessThan(100);
  });
});

describe('isExactCurrent', () => {
  it('matches the same path whatever the trailing slash, query or hash', () => {
    expect(isExactCurrent('/docs/', '/docs')).toBe(true);
    expect(isExactCurrent('/docs?tab=1#top', '/docs/')).toBe(true);
  });

  it('does not match a parent or a sibling path', () => {
    expect(isExactCurrent('/docs/intro', '/docs')).toBe(false);
    expect(isExactCurrent('/docs-extra', '/docs')).toBe(false);
  });

  it('never matches a hash- or query-only href, even on the home page', () => {
    for (const href of ['#', '#x', '?tab=x']) {
      expect(isExactCurrent('/', href)).toBe(false);
    }
  });

  it('matches nothing when there is no current path', () => {
    expect(isExactCurrent('', '/')).toBe(false);
    expect(isExactCurrent('', '')).toBe(false);
  });
});

describe('containsCurrent', () => {
  it('holds the page itself and every page nested below it', () => {
    expect(containsCurrent('/docs', '/docs/')).toBe(true);
    expect(containsCurrent('/docs/intro/', '/docs')).toBe(true);
    expect(containsCurrent('/docs/guides/setup?x=1', '/docs/')).toBe(true);
  });

  it('does not hold a path that only shares a prefix', () => {
    expect(containsCurrent('/docs-extra/intro', '/docs')).toBe(false);
  });

  it('does not hold a parent of the href', () => {
    expect(containsCurrent('/docs', '/docs/intro')).toBe(false);
  });

  it('lets the root hold only the home page', () => {
    expect(containsCurrent('/', '/')).toBe(true);
    expect(containsCurrent('/docs', '/')).toBe(false);
  });

  it('never holds anything for a hash- or query-only href or an empty current path', () => {
    for (const href of ['#', '#x', '?tab=x']) {
      expect(containsCurrent('/', href)).toBe(false);
      expect(containsCurrent('/docs', href)).toBe(false);
    }
    expect(containsCurrent('', '/docs')).toBe(false);
  });
});
