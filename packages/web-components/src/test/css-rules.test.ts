import { describe, expect, it } from 'vitest';
import { declares, paintsWithFullOpacity, ruleBodies } from './css-rules.js';

const RULE = '{ color: var(--x); opacity: 1; }';

describe('paintsWithFullOpacity', () => {
  it('matches a rule whose whole selector is the requested one', () => {
    expect(paintsWithFullOpacity(`input::placeholder ${RULE}`, 'input::placeholder', '--x')).toBe(
      true,
    );
    expect(
      paintsWithFullOpacity(
        `a { color: red; }\ninput::placeholder ${RULE}`,
        'input::placeholder',
        '--x',
      ),
    ).toBe(true);
  });

  it('matches a rule preceded by a comment', () => {
    expect(
      paintsWithFullOpacity(
        `/* note */\n  input::placeholder ${RULE}`,
        'input::placeholder',
        '--x',
      ),
    ).toBe(true);
  });

  it('does not match a selector that only ends with the requested one', () => {
    expect(
      paintsWithFullOpacity(`.limited input::placeholder ${RULE}`, 'input::placeholder', '--x'),
    ).toBe(false);
  });
});

describe('ruleBodies', () => {
  it('returns every body of adjacent rules with the same selector', () => {
    const css = ':host([disabled]) { color: var(--a); }:host([disabled]) { opacity: 0.5; }';
    expect(ruleBodies(css, ':host([disabled])').map((body) => body.trim())).toEqual([
      'color: var(--a);',
      'opacity: 0.5;',
    ]);
  });

  it('does not match a selector that only ends with the requested one', () => {
    expect(ruleBodies(':host .sketch-fill { fill: red; }', '.sketch-fill')).toEqual([]);
  });
});

describe('declares', () => {
  it('finds the declaration in a later rule for the same selector', () => {
    const css = '.sketch-fill { fill: var(--a); }\n.sketch-fill { fill: var(--b); }';
    expect(declares(css, '.sketch-fill', 'fill', '--b')).toBe(true);
  });
});
