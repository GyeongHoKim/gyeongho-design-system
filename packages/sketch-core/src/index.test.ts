import { expect, it } from 'vitest';

it('exports exactly the public runtime API', async () => {
  expect(Object.keys(await import('./index.js')).sort()).toEqual([
    'DETERMINISTIC_SEED_GLOBAL',
    'doubleLine',
    'ellipse',
    'forcedSeed',
    'line',
    'linearizePath',
    'mulberry32',
    'offset',
    'path',
    'polygon',
    'rectangle',
    'roughnessGain',
    'roundedRectangle',
    'serialize',
    'setForcedSeed',
  ]);
});
