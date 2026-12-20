import { describe, expect, it } from 'vitest';
import { itemKeys } from './itemKeys.js';

const byLabel = (item: { label: string }) => item.label;

describe('itemKeys', () => {
  it('uses the extracted key when it is unique', () => {
    expect(itemKeys([{ label: 'File' }, { label: 'Edit' }], byLabel)).toEqual(['File', 'Edit']);
  });

  it('gives every repeat of a key its own value', () => {
    const keys = itemKeys([{ label: '#' }, { label: '#' }, { label: '#' }], byLabel);
    expect(keys[0]).toBe('#');
    expect(new Set(keys).size).toBe(3);
  });

  it('keeps the keys of unique items when a repeat is added elsewhere', () => {
    const before = itemKeys([{ label: 'A' }, { label: 'B' }], byLabel);
    const after = itemKeys([{ label: 'A' }, { label: 'B' }, { label: 'A' }], byLabel);
    expect(after.slice(0, 2)).toEqual(before);
  });

  it('is empty for an empty list', () => {
    expect(itemKeys([], byLabel)).toEqual([]);
  });
});
