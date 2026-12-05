import { describe, expect, it, vi } from 'vitest';
import { composeRefs } from './mergeRefs.js';

describe('composeRefs', () => {
  const node = { id: 'node' };

  it('runs a callback ref cleanup instead of calling the ref with null (React 19)', () => {
    const refCleanup = vi.fn();
    const ref = vi.fn(() => refCleanup);
    const cleanup = composeRefs([ref], true)(node);
    expect(cleanup).toBeTypeOf('function');
    (cleanup as () => void)();
    expect(refCleanup).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledWith(node);
  });

  it('detaches refs without a cleanup when the merged cleanup runs (React 19)', () => {
    const ref = vi.fn();
    const objectRef = { current: null as typeof node | null };
    const cleanup = composeRefs<typeof node>([ref, objectRef], true)(node);
    expect(objectRef.current).toBe(node);
    (cleanup as () => void)();
    expect(ref).toHaveBeenLastCalledWith(null);
    expect(objectRef.current).toBeNull();
  });

  it('returns no cleanup on React 18, which calls the merged ref with null', () => {
    const refCleanup = vi.fn();
    const ref = vi.fn(() => refCleanup);
    const merged = composeRefs([ref], false);
    expect(merged(node)).toBeUndefined();
    merged(null);
    expect(ref).toHaveBeenLastCalledWith(null);
  });
});
