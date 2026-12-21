import { describe, expect, it } from 'vitest';
import type { SketchOptions } from '../types.js';
import { line } from './line.js';

const base: SketchOptions = { roughness: 1.2, bowing: 1, seed: 5 };

describe('line', () => {
  it('draws one double-stroked edge and no fill', () => {
    const l = line(0, 0, 100, 0, base);
    expect(l.strokePaths).toHaveLength(2);
    expect(l.fillPaths).toEqual([]);
  });

  it('ignores fillStyle and elevation', () => {
    const l = line(0, 0, 100, 0, { ...base, fillStyle: 'hachure', elevation: 4 });
    expect(l.fillPaths).toEqual([]);
    expect(l).not.toHaveProperty('shadowPaths');
  });

  it('is deterministic per seed', () => {
    expect(line(0, 0, 100, 40, base)).toEqual(line(0, 0, 100, 40, base));
    expect(line(0, 0, 100, 40, base)).not.toEqual(line(0, 0, 100, 40, { ...base, seed: 6 }));
  });

  it('matches the golden snapshot (regression lock)', () => {
    expect(line(0, 0, 100, 40, base)).toMatchSnapshot();
  });
});
