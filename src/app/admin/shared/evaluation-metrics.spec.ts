import { computeMetrics, dcg, finalRating, isRelevant } from './evaluation-metrics';

// Worked examples come from the project documentation (Recommendation Evaluation module, 5.5).
describe('evaluation metrics', () => {
  it('aggregates expert ratings with the mean and ignores missing ratings', () => {
    expect(finalRating([3, 2])).toBe(2.5);
    expect(finalRating([3, null, 1])).toBe(2);
    expect(finalRating([null, null])).toBeNull();
  });

  it('treats a final rating of 2 or more as relevant', () => {
    expect(isRelevant(2)).toBe(true);
    expect(isRelevant(1.99)).toBe(false);
    expect(isRelevant(null)).toBe(false);
  });

  it('Precision@5: 4 relevant of 5 recommended = 0.80 (doc example)', () => {
    // Frontend, Web, Software, Data Analyst relevant; Graphic Designer not.
    const top = [3, 3, 3, 2, 0];
    const m = computeMetrics({ top, pool: top });
    expect(m.relevantInTop).toBe(4);
    expect(m.precision).toBeCloseTo(0.8, 5);
  });

  it('Recall@5: 4 of 6 relevant careers in the top 5 = 0.667 (doc example)', () => {
    const top = [3, 3, 3, 2, 0];
    const pool = [...top, 3, 2]; // two more relevant careers the system missed -> 6 relevant in total
    const m = computeMetrics({ top, pool });
    expect(m.relevantInPool).toBe(6);
    expect(m.recall).toBeCloseTo(4 / 6, 5);
  });

  it('NDCG@5 is 1 when the system order is already ideal', () => {
    const top = [3, 3, 2, 1, 0];
    expect(computeMetrics({ top, pool: top }).ndcg).toBeCloseTo(1, 5);
  });

  it('NDCG@5 is lower when relevant careers are ranked lower', () => {
    const pool = [3, 3, 3, 2, 0];
    const good = computeMetrics({ top: [3, 3, 3, 2, 0], pool }).ndcg!;
    const bad = computeMetrics({ top: [0, 2, 3, 3, 3], pool }).ndcg!;
    expect(bad).toBeLessThan(good);
    expect(bad).toBeGreaterThan(0);
  });

  it('DCG uses (2^rel - 1) / log2(i + 1)', () => {
    // 7/1 + 3/log2(3)
    expect(dcg([3, 2])).toBeCloseTo(7 + 3 / (Math.log(3) / Math.log(2)), 6);
  });

  it('Recall is N/A (never NaN or 100%) when nothing in the pool is relevant', () => {
    const m = computeMetrics({ top: [0, 1, 1, 0, 0], pool: [0, 1, 1, 0, 0, 1, 0, 1, 0, 0] });
    expect(m.precision).toBe(0);
    expect(m.recall).toBeNull();
    expect(m.ndcg).not.toBeNaN(); // slightly relevant (1) careers still carry gain
  });

  it('NDCG is N/A when every rating is 0 (ideal DCG is 0)', () => {
    const m = computeMetrics({ top: [0, 0, 0, 0, 0], pool: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
    expect(m.recall).toBeNull();
    expect(m.ndcg).toBeNull();
  });
});
