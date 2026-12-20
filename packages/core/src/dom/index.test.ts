import { describe, expect, it } from 'vitest';
import * as dom from './index.js';

describe('@ghds/core/dom', () => {
  // React and web components import these names; renaming one is a breaking change.
  it('exports the shared DOM helpers by name', () => {
    expect(Object.keys(dom).sort()).toEqual([
      'isComposing',
      'lockTextSelection',
      'matchesFocusVisible',
      'measureLineBoxes',
      'sameLineBoxes',
      'scrollToOption',
      'toLocalBox',
      'wrappingAncestor',
    ]);
  });
});
