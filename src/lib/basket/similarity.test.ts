import { describe, expect, it } from 'vitest';
import { jaccardSimilarity, tokenize } from './similarity';

describe('tokenize', () => {
  it('lowercases, strips punctuation, and splits on whitespace', () => {
    expect(tokenize('2 Double Beds - Deluxe Suite')).toEqual(
      new Set(['2', 'double', 'beds', 'deluxe', 'suite'])
    );
  });
});

describe('jaccardSimilarity', () => {
  it('returns 1 for identical strings', () => {
    expect(jaccardSimilarity('Deluxe Suite', 'Deluxe Suite')).toBe(1);
  });

  it('returns 1 for two empty strings', () => {
    expect(jaccardSimilarity('', '')).toBe(1);
  });

  it('returns 0 for completely disjoint strings', () => {
    expect(jaccardSimilarity('Deluxe Suite', 'Standard Room')).toBe(0);
  });

  it('returns a partial score for partially overlapping strings', () => {
    const score = jaccardSimilarity('2 Double Beds - Deluxe Suite', '1 King Bed - Deluxe Suite');
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThan(1);
  });
});
