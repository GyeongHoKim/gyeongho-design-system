import { describe, expect, it } from 'vitest';
import { sanitizeOtp } from './otp.js';

describe('sanitizeOtp', () => {
  it('keeps only ASCII digits in numeric mode', () => {
    expect(sanitizeOtp('1a2 3-4', 'numeric')).toBe('1234');
    expect(sanitizeOtp('١٢٣', 'numeric')).toBe('');
  });

  it('drops only whitespace in text mode', () => {
    expect(sanitizeOtp('a1 b-\t2\n', 'text')).toBe('a1b-2');
  });
});
