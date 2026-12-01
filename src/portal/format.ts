/**
 * Number formatting shared by every screen, so the same value reads the same everywhere
 * (exam results, fees, the dashboard).
 */

/**
 * Round half up to `decimals` places. Plain `Math.round(n * 100) / 100` and `toFixed`
 * round 30.665 down to 30.66, because 30.665 is stored as 30.66499999…; trimming the
 * binary noise first gives the 30.67 a person would write.
 */
export function roundHalfUp(n: number, decimals = 0) {
  if (!Number.isFinite(n)) return 0
  const f = 10 ** decimals
  const scaled = Number((Math.abs(n) * f).toPrecision(15))
  return (Math.sign(n) * Math.round(scaled)) / f
}

/** "30.67%": a percentage to 2 decimals (results, averages). */
export const pctText = (p: number) => `${roundHalfUp(p, 2).toFixed(2)}%`

/**
 * Whole-number share of `part` in `whole`, for progress bars and "22% collected".
 * Rounds half up, but never shows 100% before the whole amount is in (₹44,999 of ₹45,000)
 * or 0% once something is (₹1 of ₹45,000).
 */
export function progressPercent(part: number | string, whole: number | string) {
  const p = Number(part)
  const w = Number(whole)
  if (!(w > 0) || !(p > 0)) return 0
  if (p >= w) return 100
  return Math.min(99, Math.max(1, roundHalfUp((p / w) * 100)))
}
