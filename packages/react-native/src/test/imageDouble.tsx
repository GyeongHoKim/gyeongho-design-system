import { act } from '@testing-library/react';
import { createElement, useEffect } from 'react';
import type * as ReactNative from 'react-native';

// jsdom loads no images, so react-native-web's Image never reports an error.
// The double records the image on screen and lets a test fail its load.

interface ImageDoubleProps {
  source?: { uri?: string };
  onError?: () => void;
  accessible?: boolean;
  accessibilityLabel?: string;
}

let shown: ImageDoubleProps | undefined;

/** The image the double has on screen. */
export const image = {
  /** The URI of the image on screen, or undefined when none is. */
  get uri(): string | undefined {
    return shown?.source?.uri;
  },
  /** Fail the load of the image on screen, as a broken URL would. */
  fail(): void {
    const onError = shown?.onError;
    if (!onError) {
      throw new Error('image.fail: no image with onError is on screen');
    }
    act(() => onError());
  },
};

// The real View, handed in by withImageDouble. Importing `react-native` here
// would load the module the test is mocking.
let View: typeof ReactNative.View;

function ImageDouble(props: ImageDoubleProps) {
  shown = props;
  useEffect(
    () => () => {
      shown = undefined;
    },
    [],
  );
  // Treat a labelled image as its own screen-reader element unless `accessible`
  // is false. That is the strictest of the native rules, so a test catches an
  // image that could be read out next to the avatar's own name.
  const exposed = props.accessible !== false && Boolean(props.accessibilityLabel);
  return createElement(View, {
    role: exposed ? 'img' : undefined,
    'aria-label': exposed ? props.accessibilityLabel : undefined,
  });
}

/**
 * `react-native` with its Image replaced by the double. vi.mock hoists its
 * factory above the test file's imports, so the factory imports this module
 * itself.
 *
 * ```ts
 * vi.mock('react-native', async (importOriginal) => {
 *   const { withImageDouble } = await import('../test/imageDouble.js');
 *   return withImageDouble(await importOriginal());
 * });
 * ```
 */
export function withImageDouble(actual: typeof ReactNative) {
  View = actual.View;
  return { ...actual, Image: ImageDouble };
}
