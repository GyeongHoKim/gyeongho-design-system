import { describe, expect, it, onTestFinished, vi } from 'vitest';

const REACT_18_SERVER_WARNING = 'useLayoutEffect does nothing on the server';

// React 19 dropped the server warning for layout effects, but React 18 (still a
// supported peer) logs it from every component that calls one during a server
// render. This puts the warning back so the test sees what a React 18 app sees.
vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useLayoutEffect: (...args: Parameters<typeof actual.useLayoutEffect>) => {
      if (typeof document === 'undefined') {
        console.error(`Warning: ${REACT_18_SERVER_WARNING}`);
      }
      return actual.useLayoutEffect(...args);
    },
  };
});

describe('Checkbox on the server', () => {
  it('renders without the React 18 layout effect warning', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    onTestFinished(() => error.mockRestore());
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', { value: undefined, configurable: true });
    try {
      // Import with no document, as a server does, so module-level checks see it.
      vi.resetModules();
      const { renderToString } = await import('react-dom/server');
      const { Checkbox } = await import('./Checkbox.js');
      expect(renderToString(<Checkbox label="Subscribe" />)).toContain('Subscribe');
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'document', descriptor);
    }
    expect(error).not.toHaveBeenCalledWith(expect.stringContaining(REACT_18_SERVER_WARNING));
  });
});
