import { describe, expect, it } from 'vitest';
import { filterOptionsByLabel, matchesCommandQuery } from './search.js';

describe('matchesCommandQuery', () => {
  const search = { label: 'Search emoji', keywords: ['icon', 'smiley'] };

  it('matches every command for an empty or blank query', () => {
    expect(matchesCommandQuery(search, '')).toBe(true);
    expect(matchesCommandQuery(search, '   ')).toBe(true);
    expect(matchesCommandQuery({ label: 'Calendar' }, '')).toBe(true);
  });

  it('matches the label or a keyword, ignoring case', () => {
    expect(matchesCommandQuery(search, 'EMO')).toBe(true);
    expect(matchesCommandQuery(search, 'Smil')).toBe(true);
    expect(matchesCommandQuery(search, 'calendar')).toBe(false);
  });

  it('ignores spaces around the query', () => {
    expect(matchesCommandQuery(search, ' icon ')).toBe(true);
  });

  it('matches a query that runs from the label into a keyword', () => {
    expect(matchesCommandQuery(search, 'emoji icon')).toBe(true);
  });

  it('does not match the group a command belongs to', () => {
    const inGroup = { label: 'Profile', group: 'Settings' };
    expect(matchesCommandQuery(inGroup, 'settings')).toBe(false);
  });
});

describe('filterOptionsByLabel', () => {
  const options = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'cherry', label: 'Cherry', keywords: ['apple'] },
  ];

  it('keeps every option, in order, for an empty or blank query', () => {
    expect(filterOptionsByLabel(options, '')).toEqual(options);
    expect(filterOptionsByLabel(options, '  ')).toEqual(options);
  });

  it('keeps the options whose label contains the query, ignoring case and spaces around it', () => {
    expect(filterOptionsByLabel(options, 'AN')).toEqual([options[1]]);
    expect(filterOptionsByLabel(options, 'ban ')).toEqual([options[1]]);
  });

  it('looks at the label only', () => {
    expect(filterOptionsByLabel(options, 'apple')).toEqual([options[0]]);
  });
});
