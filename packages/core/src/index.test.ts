import { describe, expect, it } from 'vitest';
import * as core from './index.js';

describe('@ghds/core', () => {
  // Three platform packages import these names; renaming one is a breaking change.
  it('exports the shared helpers by name', () => {
    expect(Object.keys(core).sort()).toEqual([
      'DEFAULT_PANEL_BOUNDS',
      'TOAST_DEFAULT_DURATION',
      'createTypeahead',
      'enabledIndexes',
      'filterOptionsByLabel',
      'findTypeaheadMatch',
      'firstEnabled',
      'initialPanelSizes',
      'lastEnabled',
      'matchesCommandQuery',
      'paginationRange',
      'panelBounds',
      'resizePair',
      'sanitizeOtp',
      'stepWrapped',
      'toPx',
    ]);
  });

  it('keeps a toast up for five seconds by default', () => {
    expect(core.TOAST_DEFAULT_DURATION).toBe(5000);
  });
});
