import { describe, expect, it } from 'vitest';
import { paintsWithFullOpacity } from './css-rules.js';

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
