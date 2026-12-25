// Recommendation evaluation maths (Doc, "Recommendation Evaluation and Testing Module", 5.5).
// The real calculation is done by the backend; this copy drives the sample admin UI and doubles as the specification.

/** Expert ratings: 0 Not relevant, 1 Slightly, 2 Moderately, 3 Highly relevant. A career is "relevant" at 2 or more. */
export const RELEVANT_AT = 2;
export const RATING_LABELS = ['Not relevant', 'Slightly relevant', 'Moderately relevant', 'Highly relevant'];
/** Minimum number of eligible careers in a case before metrics may be calculated (memory.md: EVAL_MIN_POOL). */
export const MIN_POOL = 10;
export const CUTOFF = 5;

/** Aggregated expert rating of one career (mean of the ratings that were given), or null if nobody rated it yet. */
export function finalRating(ratings: (number | null)[]): number | null {
  const given = ratings.filter((r): r is number => r !== null);
  return given.length ? given.reduce((a, b) => a + b, 0) / given.length : null;
}

export const isRelevant = (final: number | null): boolean => final !== null && final >= RELEVANT_AT;

export interface MetricInput {
  /** Final rating of the careers the system recommended, in rank order (rank 1 first). */
  top: (number | null)[];
  /** Final rating of every eligible career in the pool (includes the recommended ones). */
  pool: (number | null)[];
}

export interface Metrics {
  precision: number | null;
  recall: number | null;
  ndcg: number | null;
  relevantInPool: number;
  relevantInTop: number;
}

const log2 = (x: number) => Math.log(x) / Math.log(2);

/** DCG@k = sum over positions i = 1..k of (2^rel_i - 1) / log2(i + 1). */
export function dcg(rels: number[]): number {
  return rels.slice(0, CUTOFF).reduce((sum, rel, i) => sum + (Math.pow(2, rel) - 1) / log2(i + 2), 0);
}

export function computeMetrics({ top, pool }: MetricInput): Metrics {
  const relevantInTop = top.slice(0, CUTOFF).filter(isRelevant).length;
  const relevantInPool = pool.filter(isRelevant).length;

  const precision = relevantInTop / CUTOFF;
  // Nothing relevant in the pool: recall and NDCG are undefined (never NaN, never 1).
  const recall = relevantInPool > 0 ? relevantInTop / relevantInPool : null;

  const actual = dcg(top.slice(0, CUTOFF).map((r) => r ?? 0));
  const ideal = dcg(pool.map((r) => r ?? 0).sort((a, b) => b - a));
  const ndcg = ideal > 0 ? actual / ideal : null;

  return { precision, recall, ndcg, relevantInPool, relevantInTop };
}

export const pct = (v: number | null): string => (v === null ? 'N/A' : `${(v * 100).toFixed(1)}%`);
export const fixed = (v: number | null, digits = 2): string => (v === null ? 'N/A' : v.toFixed(digits));
