/** Which characters a one-time-code input accepts. */
export type OtpMode = 'numeric' | 'text';

function isOtpChar(char: string, mode: OtpMode): boolean {
  return mode === 'numeric' ? /^[0-9]$/.test(char) : /^\S$/.test(char);
}

/**
 * `raw` with every character the mode rejects removed: anything but a digit
 * for `'numeric'`, whitespace for `'text'`. Callers cut the result to the
 * code length themselves, from the front for a paste and from the back for a
 * typed key.
 */
export function sanitizeOtp(raw: string, mode: OtpMode): string {
  return Array.from(raw)
    .filter((char) => isOtpChar(char, mode))
    .join('');
}
