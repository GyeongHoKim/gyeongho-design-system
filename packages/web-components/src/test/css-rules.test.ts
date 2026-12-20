import { describe, expect, it } from 'vitest';
import {
  cssRules,
  declares,
  lastValueFor,
  paintsWithFullOpacity,
  ruleBodies,
  ruleIndex,
} from './css-rules.js';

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

describe('cssRules', () => {
  it('leaves out rules nested in an at-rule block', () => {
    const css =
      '.a { fill: red; }\n@media (forced-colors: active) { .b { fill: blue; } .c { fill: blue; } }\n.d { fill: green; }';
    expect(cssRules(css).map((rule) => rule.selectors)).toEqual([['.a'], ['.d']]);
  });
});

describe('lastValueFor', () => {
  it('reads a selector out of a selector list', () => {
    expect(lastValueFor(':host([a]), :host([b]) { fill: red; }', ':host([b])', 'fill')).toBe('red');
  });

  it('returns the last value across rules, as the cascade does', () => {
    const css = '.x { fill: red; }\n/* later */\n.x { stroke: blue; }\n.x { fill: green; }';
    expect(lastValueFor(css, '.x', 'fill')).toBe('green');
    expect(lastValueFor(css, '.x', 'stroke')).toBe('blue');
  });

  it('ignores selectors that only contain the requested one', () => {
    expect(lastValueFor(':host([a]) .x { fill: red; }', '.x', 'fill')).toBeUndefined();
  });

  it('does not treat a custom property as the property it ends with', () => {
    expect(lastValueFor('.x { --fill: red; }', '.x', 'fill')).toBeUndefined();
  });
});

describe('ruleIndex', () => {
  const css = '.a { fill: red; }\n.b, .c { fill: blue; }\n.a { fill: blue; }';
  const blue = (body: string): boolean => body.includes('fill: blue');

  it('finds the first matching rule in source order', () => {
    expect(ruleIndex(css, '.a', blue)).toBe(2);
    expect(ruleIndex(css, '.c', blue)).toBe(1);
  });

  it('returns -1 when no rule for the selector passes the predicate', () => {
    expect(ruleIndex(css, '.b', (body) => body.includes('red'))).toBe(-1);
  });
});
