// Time controls. Lichess and Chess.com name them slightly differently, and a
// pasted PGN only has a "TimeControl" like "180+2" (3 minutes + 2 seconds a
// move). We turn all of them into the same five names.
export const SPEEDS = ['Bullet', 'Blitz', 'Rapid', 'Classical', 'Correspondence']

export function speedOf(game) {
  const s = String(game.speed ?? '').toLowerCase()
  if (s === 'ultrabullet' || s === 'bullet') return 'Bullet'
  if (s === 'blitz') return 'Blitz'
  if (s === 'rapid') return 'Rapid'
  if (s === 'classical' || s === 'standard') return 'Classical'
  if (s === 'correspondence' || s === 'daily' || s.includes('/')) return 'Correspondence'
  // PGN "TimeControl": base seconds + increment. Lichess's rule: base + 40 x increment.
  const m = s.match(/^(\d+)(?:\+(\d+))?$/)
  if (m) {
    const t = Number(m[1]) + 40 * Number(m[2] ?? 0)
    return t < 180 ? 'Bullet' : t < 480 ? 'Blitz' : t < 1500 ? 'Rapid' : 'Classical'
  }
  return 'Unknown'
}
