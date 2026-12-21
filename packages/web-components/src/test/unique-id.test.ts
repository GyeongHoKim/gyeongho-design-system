import { describe, expect, it } from 'vitest';
import { uniqueId } from '../unique-id.js';

describe('uniqueId', () => {
  it('starts the id with the prefix', () => {
    expect(uniqueId('gh-input')).toMatch(/^gh-input-\d+$/);
  });

  it('never repeats an id, even across prefixes', () => {
    const ids = [uniqueId('gh-a'), uniqueId('gh-a'), uniqueId('gh-b'), uniqueId('gh-a')];
    const suffixes = ids.map((id) => id.slice(id.lastIndexOf('-') + 1));
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(suffixes).size).toBe(ids.length);
  });
});
