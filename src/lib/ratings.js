// Opponent-rating helpers: bands of 200 points, e.g. "1400–1599".
export const BAND = 200

export function bandOf(rating) {
  if (!rating) return null
  const low = Math.floor(rating / BAND) * BAND
  return { low, label: `${low}–${low + BAND - 1}` }
}
