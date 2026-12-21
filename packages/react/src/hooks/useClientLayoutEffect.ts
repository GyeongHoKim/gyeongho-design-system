import { useEffect, useLayoutEffect } from 'react';

/**
 * A layout effect on the client. On the server it is a plain effect, which
 * never runs there, because React 18 warns about every layout effect a server
 * render calls.
 */
export const useClientLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect;
