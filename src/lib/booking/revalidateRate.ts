/**
 * Simulated price/availability re-check for a ranked recommendation
 * candidate, run once — right after the primary booking attempt fails,
 * immediately before an alternative is shown. Deterministic, like
 * `simulateBooking`: the top-ranked candidate (rank 0) is treated as
 * already gone whenever a fallback candidate actually exists, so the
 * demo can show the recovery flow falling through to the next-best
 * option rather than only ever exercising the happy path.
 */
export function isRateStillAvailable(rank: number, totalCandidates: number): boolean {
  if (rank === 0 && totalCandidates > 1) return false;
  return true;
}
