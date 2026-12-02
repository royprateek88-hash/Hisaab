import { describe, expect, it } from 'vitest';
import { computeScaledDimensions } from './photo';

describe('photo helpers', () => {
  it('keeps dimensions unchanged when within maxSide', () => {
    expect(computeScaledDimensions(1200, 800, 1600)).toEqual({ width: 1200, height: 800 });
    expect(computeScaledDimensions(1600, 1600, 1600)).toEqual({ width: 1600, height: 1600 });
  });

  it('scales landscape and portrait photos proportionally to max 1600px', () => {
    expect(computeScaledDimensions(3200, 2400, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(computeScaledDimensions(1800, 3600, 1600)).toEqual({ width: 800, height: 1600 });
  });

  it('throws on non-positive dimensions', () => {
    expect(() => computeScaledDimensions(0, 100)).toThrow();
    expect(() => computeScaledDimensions(100, -5)).toThrow();
  });
});
