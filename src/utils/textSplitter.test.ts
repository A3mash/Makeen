import { describe, expect, it } from 'vitest';
import { splitTextIntoChunks } from './textSplitter';

describe('splitTextIntoChunks', () => {
  it('returns no chunks for empty text', () => {
    expect(splitTextIntoChunks('')).toEqual([]);
  });

  it('keeps short text in a single chunk', () => {
    expect(splitTextIntoChunks('مرحبا بالعالم')).toEqual(['مرحبا بالعالم']);
  });

  it('splits long text into bounded, overlapping chunks that cover everything', () => {
    const text = 'الخلية هي الوحدة الأساسية للحياة. '.repeat(500);
    const chunks = splitTextIntoChunks(text, 1000, 0.1);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(1000);
    expect(chunks[0].startsWith('الخلية')).toBe(true);
    expect(text.endsWith(chunks[chunks.length - 1])).toBe(true);
  });
});
