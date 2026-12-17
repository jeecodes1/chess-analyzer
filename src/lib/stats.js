// Turning a list of analysed games into the numbers shown on screen.
import { Chess } from 'chess.js'
import { positionKey } from './positionKey.js'

export const points = (g) => (g.result === 'win' ? 1 : g.result === 'draw' ? 0.5 : 0)

// Group identical mistakes: same position + same move you played.
export const groupKey = (fen, san) => `${positionKey(new Chess(fen))}|${san}`

export function groupDeviations(games) {
  const groups = new Map()
  for (const g of games) {
    const j = g.judged
    if (!j) continue
    const key = groupKey(j.fen, j.played.san)
    const grp = groups.get(key) ?? {
      key,
      fen: j.fen,
      line: j.line,
      moveNumber: j.moveNumber,
      color: g.playerColor,
      played: j.played,
      best: j.best,
      bookMoves: j.bookMoves,
      leftBy: g.deviation?.leftBy,
      family: g.family,
      opening: g.opening.name,
      games: [],
      totalLoss: 0,
    }
    grp.games.push(g)
    grp.totalLoss += j.loss
    groups.set(key, grp)
  }
  return [...groups.values()].map((grp) => {
    const avgLoss = grp.totalLoss / grp.games.length
    const rated = grp.games.filter((g) => g.opponentRating)
    return {
      ...grp,
      avgOpponent: rated.length ? Math.round(rated.reduce((s, g) => s + g.opponentRating, 0) / rated.length) : null,
      count: grp.games.length,
      avgLoss,
      score: grp.games.reduce((s, g) => s + points(g), 0) / grp.games.length,
    }
  })
}

// A tree of the moves you actually played, with how you scored in each line.
export function buildTree(games, maxPly = 12) {
  // Each node remembers its moves from the start (path), for the mini boards.
  const root = { san: 'Start', path: [], count: 0, points: 0, children: new Map() }
  for (const g of games) {
    let node = root
    node.count++
    node.points += points(g)
    for (const san of g.moves.slice(0, maxPly)) {
      if (!node.children.has(san))
        node.children.set(san, { san, path: [...node.path, san], count: 0, points: 0, children: new Map() })
      node = node.children.get(san)
      node.count++
      node.points += points(g)
    }
  }
  return root
}

export function sanToUci(fen, san) {
  try {
    return new Chess(fen).move(san).lan
  } catch {
    return null
  }
}
