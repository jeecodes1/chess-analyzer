// Engine scores for display. score = { cp } (centipawns) or { mate } (moves to mate),
// from White's point of view.
// The bar size uses the same curve as Lichess, so +1 pawn is about 59% white.
export function whiteShare({ cp, mate }) {
  if (mate != null) return mate > 0 ? 100 : 0
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * (cp ?? 0))) - 1)
}

export function scoreText({ cp, mate }) {
  if (mate != null) return `${mate > 0 ? '' : '-'}M${Math.abs(mate)}`
  const v = (cp ?? 0) / 100
  return `${v > 0 ? '+' : ''}${v.toFixed(1)}`
}

