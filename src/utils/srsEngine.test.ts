import { describe, expect, it } from 'vitest';
import { calculateNextReview } from './srsEngine';

const fresh = { interval: 0, easeFactor: 2.5, repetitions: 0 };

describe('calculateNextReview (SM-2)', () => {
  it('schedules 1 day, then 6 days, for the first two correct answers', () => {
    const first = calculateNextReview(fresh, 5);
    expect(first.interval).toBe(1);
    expect(first.repetitions).toBe(1);
    const second = calculateNextReview(first, 5);
    expect(second.interval).toBe(6);
    expect(second.repetitions).toBe(2);
  });

  it('multiplies the interval by the ease factor afterwards', () => {
    const third = calculateNextReview({ interval: 6, easeFactor: 2.5, repetitions: 2 }, 4);
    expect(third.interval).toBe(15);
    expect(third.repetitions).toBe(3);
  });

  it('resets repetitions and interval after a wrong answer', () => {
    const result = calculateNextReview({ interval: 15, easeFactor: 2.5, repetitions: 3 }, false);
    expect(result.repetitions).toBe(0);
    expect(result.interval).toBe(1);
  });

  it('never lets the ease factor drop below 1.3', () => {
    let card = { interval: 1, easeFactor: 1.35, repetitions: 0 };
    for (let i = 0; i < 5; i++) card = calculateNextReview(card, 0);
    expect(card.easeFactor).toBe(1.3);
  });

  it('treats booleans as quality 4 (true) and 0 (false)', () => {
    expect(calculateNextReview(fresh, true).repetitions).toBe(1);
    expect(calculateNextReview(fresh, false).repetitions).toBe(0);
  });

  it('sets nextReviewDate in the future by `interval` days', () => {
    const before = Date.now();
    const result = calculateNextReview(fresh, 5);
    expect(result.nextReviewDate).toBeGreaterThanOrEqual(before + 24 * 60 * 60 * 1000);
  });
});
