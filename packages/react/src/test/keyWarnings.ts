import { vi } from 'vitest';

/** Runs `body` and returns the duplicate-key warnings React logged meanwhile. */
export async function duplicateKeyWarnings(body: () => unknown): Promise<unknown[][]> {
  const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    await body();
    return errorSpy.mock.calls.filter((args) =>
      args.some((arg) => typeof arg === 'string' && arg.includes('same key')),
    );
  } finally {
    errorSpy.mockRestore();
  }
}
