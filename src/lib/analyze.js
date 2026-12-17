// The heart of the app: for one game, find where it left opening theory and
// ask Stockfish how much that cost.
import { Chess } from 'chess.js'
import { positionKey } from './positionKey.js'

// How bad a move is, by how many centipawns it gave away compared with
// Stockfish's best move. 100 centipawns = 1 pawn.
export function severity(loss) {
  if (loss >= 250) return 'blunder'
  if (loss >= 100) return 'mistake'
  if (loss >= 50) return 'inaccuracy'
  return 'good'
}

const clamp = (x) => Math.max(-1000, Math.min(1000, x))

function uciToSan(fen, uci) {
  if (!uci) return null
  const c = new Chess(fen)
  try {
    return c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san
  } catch {
    return uci
  }
}

// Opening names look like "Sicilian Defense: Najdorf Variation, English Attack".
// family = the part before ':', variation = the first part after it.
export const familyOf = (name) => name.split(':')[0].trim()
export const variationOf = (name) => name.split(':')[1]?.split(',')[0].trim() || 'Main line'

// Step 1 (no engine): replay the game against the book.
export function findDeviation(game, book) {
  const chess = new Chess()
  let opening = { name: 'Unknown opening', eco: '' }
  let deviation = null

  for (let ply = 0; ply < game.moves.length; ply++) {
    const before = book.get(positionKey(chess))
    const fenBefore = chess.fen()
    const san = game.moves[ply]
    try {
      chess.move(san)
    } catch {
      break
    }
    const after = book.get(positionKey(chess))
    if (after) {
      // Still in theory (possibly by transposition). Remember the latest name.
      if (after.name) opening = { name: after.name, eco: after.eco }
      continue
    }
    // This move took the game out of the book.
    const mover = ply % 2 === 0 ? 'white' : 'black'
    const theoryRanOut = !before || before.bookMoves.size === 0
    deviation = {
      ply, // 0-based half-move index of the move that left theory
      leftBy: theoryRanOut ? 'nobody' : mover === game.playerColor ? 'you' : 'opponent',
      fenBefore,
      san,
      bookMoves: before ? [...before.bookMoves] : [],
    }
    break
  }

  return {
    opening,
    family: familyOf(opening.name),
    variation: variationOf(opening.name),
    deviation,
  }
}

// Step 2 (engine): judge YOUR first move outside theory. If you left the book
// that's the deviation itself; if your opponent left first, it's your reply.
export async function judgeGame(game, found, evaluate, depth) {
  const d = found.deviation
  if (!d) return null
  const myPly = d.leftBy === 'opponent' ? d.ply + 1 : (d.ply % 2 === 0) === (game.playerColor === 'white') ? d.ply : d.ply + 1
  if (myPly >= game.moves.length) return null

  const chess = new Chess()
  for (let i = 0; i < myPly; i++) chess.move(game.moves[i])
  const fen = chess.fen()
  const line = game.moves.slice(0, myPly)

  // Book moves at this position (only meaningful if we are still at the deviation point)
  const bookMoves = myPly === d.ply ? d.bookMoves : []

  const best = await evaluate(fen, depth) // score for the side to move = you
  const playedMove = chess.move(game.moves[myPly])
  const afterFen = chess.fen()
  const reply = await evaluate(afterFen, depth) // score for your opponent
  const bestScore = clamp(best.score)
  const playedScore = clamp(-reply.score)
  const loss = best.bestMove === playedMove.lan ? 0 : Math.max(0, bestScore - playedScore)

  return {
    ply: myPly,
    moveNumber: Math.floor(myPly / 2) + 1,
    fen,
    line,
    played: { san: playedMove.san, uci: playedMove.lan },
    best: { san: uciToSan(fen, best.bestMove), uci: best.bestMove },
    bookMoves,
    evalBefore: bestScore,
    evalAfter: playedScore,
    loss,
    severity: severity(loss),
  }
}

// Step 1, "deep theory" version: instead of the named-openings list, ask the
// Lichess masters database move by move. A move counts as theory if masters
// have played it in at least 1% of games from that position (and 3+ games).
// Theory "runs out" when fewer than 20 master games reached the position.
// Needs a Lichess token (see explorer.js). Results are cached, so the common
// first moves are only looked up once for all your games.
export async function findDeviationDeep(game, book, explorer) {
  const base = findDeviation(game, book) // still used for the opening's name
  const chess = new Chess()
  let deviation = null
  for (let ply = 0; ply < Math.min(game.moves.length, 40); ply++) {
    const fenBefore = chess.fen()
    const data = await explorer(fenBefore)
    const san = game.moves[ply]
    const mover = ply % 2 === 0 ? 'white' : 'black'
    const threshold = Math.max(3, data.total * 0.01)
    const theory = data.moves.filter((m) => m.games >= threshold)
    if (data.total < 20) {
      deviation = { ply, leftBy: 'nobody', fenBefore, san, bookMoves: theory.map((m) => m.san) }
      break
    }
    if (!theory.some((m) => m.san === san)) {
      deviation = {
        ply,
        leftBy: mover === game.playerColor ? 'you' : 'opponent',
        fenBefore,
        san,
        bookMoves: theory.map((m) => m.san),
      }
      break
    }
    chess.move(san)
  }
  return { ...base, deviation }
}
