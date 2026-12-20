import { describe, expect, it } from 'vitest';
import { setCustomState } from '../custom-state.js';

describe('setCustomState', () => {
  it('adds the state when on and removes it when off', () => {
    const states = new Set<string>();
    const internals = { states } as unknown as ElementInternals;
    setCustomState(internals, 'checked', true);
    expect(states.has('checked')).toBe(true);
    setCustomState(internals, 'checked', true);
    expect([...states]).toEqual(['checked']);
    setCustomState(internals, 'checked', false);
    expect(states.has('checked')).toBe(false);
  });

  it('does nothing where the engine has no custom states', () => {
    const internals = {} as ElementInternals;
    expect(() => setCustomState(internals, 'checked', true)).not.toThrow();
  });
});
