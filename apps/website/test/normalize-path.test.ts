import { describe, expect, it } from 'vitest';
import { normalizePath } from '../src/lib/normalizePath';

// GHD-73: BaseLayout normalized paths with `/\/+$/`, which backtracks
// quadratically on a long run of `/` followed by a non-slash. The helper must
// keep the same output while running in linear time.

describe('normalizePath', () => {
  it.each([
    ['/', '/'],
    ['', '/'],
    ['///', '/'],
    ['/en/components/', '/en/components'],
    ['/en/components///', '/en/components'],
    ['/en/components', '/en/components'],
    ['/base/ko/', '/base/ko'],
  ])('normalizes %j to %j', (input, expected) => {
    expect(normalizePath(input)).toBe(expected);
  });

  it('keeps a query string and hash untouched (pathname input only)', () => {
    expect(normalizePath('/a/?q=1')).toBe('/a/?q=1');
  });

  it.each([
    ['a long run of "/" followed by a non-slash', `${'/'.repeat(50_000)}x`],
    ['a long run of "/"', '/'.repeat(50_000)],
  ])('handles %s in linear time', (_name, input) => {
    const start = performance.now();
    normalizePath(input);
    expect(performance.now() - start).toBeLessThan(100);
  });
});
