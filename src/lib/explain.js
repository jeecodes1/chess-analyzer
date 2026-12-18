// Turning engine numbers into plain-English reasons. Free and in your browser:
// no AI service, just chess rules of thumb checked on the board.
//
// We compare two futures: the position after YOUR move and after Stockfish's
// BEST move. Anything that is worse after your move (lost material, a hanging
// piece, a weakened king, new pawn weaknesses, slower development, less
// central control) becomes a sentence.
import { Chess } from 'chess.js'

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }
const FILES = 'abcdefgh'
const CENTER = ['d4', 'e4', 'd5', 'e5']
const START = { w: { n: ['b1', 'g1'], b: ['c1', 'f1'] }, b: { n: ['b8', 'g8'], b: ['c8', 'f8'] } }
const other = (c) => (c === 'w' ? 'b' : 'w')

function play(fen, uci) {
  const c = new Chess(fen)
  c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  return c
}

// Play an engine line (UCI moves) as far as it is legal, up to `max` moves.
// Also records the material balance before the last move, because a line
// often stops in the middle of an exchange.
function playLine(chess, line, max) {
  const c = new Chess(chess.fen())
  const sans = []
  let prev = null
  for (const uci of line.slice(0, max)) {
    try {
      prev = c.fen()
      sans.push(c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san)
    } catch {
      break
    }
  }
  return { chess: c, sans, prev: prev ? new Chess(prev) : c }
}
// Your material lead at the end of a line, taking the better (best=true) or
// worse of the last two positions, so a half-finished exchange doesn't count.
const settled = (line, me, best) => {
  const a = balance(line.chess, me)
  const b = balance(line.prev, me)
  return best ? Math.max(a, b) : Math.min(a, b)
}

function pieces(chess, color) {
  const out = []
  for (const row of chess.board()) for (const sq of row) if (sq && sq.color === color) out.push(sq)
  return out
}
const material = (chess, color) => pieces(chess, color).reduce((s, p) => s + VALUE[p.type], 0)
const balance = (chess, me) => material(chess, me) - material(chess, other(me))

// Pieces of `me` that the opponent can win: attacked and either undefended or
// attacked by something cheaper.
function hanging(chess, me) {
  const out = []
  for (const p of pieces(chess, me)) {
    if (p.type === 'k') continue
    const attackers = chess.attackers(p.square, other(me))
    if (!attackers.length) continue
    const defenders = chess.attackers(p.square, me)
    const cheapest = Math.min(...attackers.map((s) => VALUE[chess.get(s).type] || 99))
    if (!defenders.length || cheapest < VALUE[p.type]) out.push({ ...p, by: attackers[0] })
  }
  return out
}

// Pawn-structure weaknesses for one side.
function pawnFiles(chess, color) {
  const files = Array(8).fill(0)
  for (const p of pieces(chess, color)) if (p.type === 'p') files[FILES.indexOf(p.square[0])]++
  return files
}
function doubled(chess, color) {
  return pawnFiles(chess, color)
    .map((n, i) => (n > 1 ? FILES[i] : null))
    .filter(Boolean)
}
function isolated(chess, color) {
  const f = pawnFiles(chess, color)
  return f.map((n, i) => (n && !f[i - 1] && !f[i + 1] ? FILES[i] : null)).filter(Boolean)
}
// A "hole": a square in front of your position (c-f files) that none of your
// pawns can ever attack again, so an enemy piece can sit there safely.
function holes(chess, color) {
  const ranks = color === 'w' ? [3, 4] : [6, 5]
  const pawns = pieces(chess, color).filter((p) => p.type === 'p')
  const out = []
  for (let fi = 2; fi <= 5; fi++)
    for (const r of ranks) {
      const sq = `${FILES[fi]}${r}`
      const occupant = chess.get(sq)
      if (occupant && occupant.type === 'p' && occupant.color === color) continue
      const canCover = pawns.some((p) => {
        const pf = FILES.indexOf(p.square[0])
        const pr = Number(p.square[1])
        return Math.abs(pf - fi) === 1 && (color === 'w' ? pr < r : pr > r)
      })
      if (!canCover) out.push(`${FILES[fi]}${r}`)
    }
  return out
}
const undeveloped = (chess, color) =>
  [...START[color].n, ...START[color].b].filter((sq) => {
    const p = chess.get(sq)
    return p && p.color === color && (p.type === 'n' || p.type === 'b')
  }).length
const centerControl = (chess, color) => CENTER.reduce((s, sq) => s + chess.attackers(sq, color).length, 0)

export function evalWords(cp) {
  const a = Math.abs(cp)
  if (a >= 300) return cp > 0 ? 'winning for you' : 'losing for you'
  if (a >= 150) return cp > 0 ? 'clearly better for you' : 'clearly worse for you'
  if (a >= 50) return cp > 0 ? 'slightly better for you' : 'slightly worse for you'
  return 'roughly equal'
}
const pawnsText = (n) =>
  n === 1 ? 'a pawn' : n === 3 ? 'a piece' : n >= 9 ? "a queen's worth of material" : n >= 5 ? "a rook's worth of material" : `${n} pawns`
const sign = (cp) => `${cp > 0 ? '+' : ''}${(cp / 100).toFixed(1)}`

// fen: position before your move. played/best: { san, uci }.
// bestLine: Stockfish's line from fen. replyLine: Stockfish's line after your move.
// tried: true when this is a move you tried on the board (not from your games).
// gameMove: { san, after } = the move from your games in this position and its score, to compare with.
export function explainDeviation({ fen, played, best, bookMoves = [], bestLine = [], replyLine = [], before, after, tried = false, gameMove = null, replyTo = null }) {
  const start = new Chess(fen)
  const me = start.turn()
  const moveNo = Number(fen.split(' ')[5])
  const label = (san) => `${moveNo}${me === 'w' ? '.' : '...'}${san}`
  const afterPlayed = play(fen, played.uci)
  const afterBest = best.uci ? play(fen, best.uci) : afterPlayed
  const loss = Math.max(0, before - after)
  const same = best.uci === played.uci

  const why = [] // what is wrong with your move
  const better = [] // what the better move does

  // --- Theory ---
  let intro
  if (replyTo) {
    const side = me === 'w' ? 'White' : 'Black'
    intro = `Now from ${side}'s side: after ${replyTo}, ${side}'s best answer is ${label(played.san)}. "You" below means ${side}.`
  } else if (tried) {
    intro = `You tried ${label(played.san)}.`
    if (bookMoves.includes(played.san)) intro += ' That is a theory move.'
    else if (bookMoves.length) intro += ` Theory plays ${bookMoves.slice(0, 3).join(' or ')} here.`
  } else if (bookMoves.length && !bookMoves.includes(played.san)) {
    intro = `Theory plays ${bookMoves.slice(0, 3).join(' or ')} here. You chose ${label(played.san)} instead.`
  } else {
    intro = `This is where you were on your own: ${label(played.san)}.`
  }

  // --- Verdict ---
  let verdict
  if (replyTo) {
    verdict = `It leaves the position ${evalWords(after).replace('for you', `for ${me === 'w' ? 'White' : 'Black'}`)} (${sign(after)}).`
  } else if (same || loss < 20) {
    verdict = `${tried ? 'Good choice' : 'Good news'}: Stockfish agrees with ${tried ? 'this' : 'your'} move. The position stays ${evalWords(after)} (${sign(after)}).`
  } else if (loss < 50) {
    verdict = `A small concession rather than a mistake: the position goes from ${sign(before)} to ${sign(after)} (${evalWords(after)}).`
  } else {
    verdict = `It turns a position that is ${evalWords(before)} (${sign(before)}) into one that is ${evalWords(after)} (${sign(after)}).`
  }

  if (!same && loss >= 20) {
    // --- 1. What Stockfish's reply does: material ---
    const reply = replyLine[0]
    const pl = playLine(afterPlayed, replyLine, 7)
    const bl = playLine(afterBest, bestLine.slice(1), 7)
    const lost = settled(bl, me, false) - settled(pl, me, true)
    if (reply) {
      const r = new Chess(afterPlayed.fen()).move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] })
      let s = `Your opponent's best answer is ${r.san}`
      if (r.captured) s += `, taking your ${NAME[r.captured]} on ${r.to}`
      else if (r.san.includes('+')) s += ', with check'
      // Only mention material when the engine's score agrees it is really lost.
      if (lost >= 1 && loss >= 60 * lost) s += `. Stockfish's line (${pl.sans.join(' ')}) ends with you ${pawnsText(lost)} down`
      why.push(`${s}.`)
    }

    // --- 2. Hanging pieces ---
    const was = new Set(hanging(afterBest, me).map((p) => p.square))
    if (reply) was.add(reply.slice(2, 4)) // already said: the reply takes it
    // A piece that just captured something of equal or higher value is only
    // being traded, not given away.
    const playedMove = new Chess(fen).move({ from: played.uci.slice(0, 2), to: played.uci.slice(2, 4), promotion: played.uci[4] })
    if (playedMove.captured && VALUE[playedMove.captured] >= VALUE[playedMove.piece]) was.add(playedMove.to)
    for (const p of hanging(afterPlayed, me).filter((p) => !was.has(p.square)).slice(0, 2)) {
      const by = afterPlayed.get(p.by)
      why.push(`It leaves your ${NAME[p.type]} on ${p.square} loose: the ${NAME[by.type]} on ${p.by} can take it.`)
    }

    // --- 3. King safety ---
    const rightsBefore = start.getCastlingRights(me)
    const rightsPlayed = afterPlayed.getCastlingRights(me)
    const rightsBest = afterBest.getCastlingRights(me)
    const castled = played.san.startsWith('O-O')
    const hadRights = rightsBefore.k || rightsBefore.q
    if (!castled && hadRights && !rightsPlayed.k && !rightsPlayed.q && (rightsBest.k || rightsBest.q))
      why.push('It throws away your right to castle, so your king may get stuck in the centre.')
    const moved = afterPlayed.get(played.uci.slice(2, 4))
    const fromFile = played.uci[0]
    const kingSq = pieces(afterPlayed, me).find((p) => p.type === 'k').square
    const kingSide = 'fgh'.includes(kingSq[0]) || rightsPlayed.k
    const queenSide = 'abc'.includes(kingSq[0])
    if (moved?.type === 'p' && ((kingSide && 'fgh'.includes(fromFile)) || (queenSide && 'abc'.includes(fromFile)))) {
      why.push(
        fromFile === 'f'
          ? `Pushing the f-pawn opens the diagonal towards your king (${me === 'w' ? 'e1–h4 / g1–a7' : 'e8–h5 / g8–a2'}) and loosens its shelter.`
          : `Pushing the ${fromFile}-pawn weakens the pawn shield in front of ${kingSide ? 'your king (or where it wants to castle)' : 'your king'}: those pawns can't move back, and the squares around it get weaker.`,
      )
    } else if (moved?.type === 'k' && !castled) {
      why.push('Moving the king by hand (instead of castling) leaves it exposed and blocks your rooks.')
    }

    // --- 4. Pawn structure ---
    const newDoubled = doubled(afterPlayed, me).filter((f) => !doubled(afterBest, me).includes(f))
    const newIsolated = isolated(afterPlayed, me).filter((f) => !isolated(afterBest, me).includes(f))
    if (newDoubled.length) why.push(`It gives you doubled pawns on the ${newDoubled.join(' and ')}-file: they can't protect each other and are easy targets.`)
    if (newIsolated.length) why.push(`It leaves an isolated ${newIsolated[0]}-pawn with no pawn beside it to defend it in the endgame.`)
    if (moved?.type === 'p') {
      const newHoles = holes(afterPlayed, me).filter((sq) => !holes(afterBest, me).includes(sq)).slice(0, 2)
      if (newHoles.length)
        why.push(
          `It creates a hole on ${newHoles.join(' and ')}: none of your pawns can ever cover ${newHoles.length > 1 ? 'those squares' : 'that square'} again, so an enemy knight can settle there.`,
        )
    }

    // --- 5. Development and tempo ---
    const devPlayed = undeveloped(afterPlayed, me)
    const devBest = undeveloped(afterBest, me)
    const movedFrom = played.uci.slice(0, 2)
    const fromStart = [...START[me].n, ...START[me].b].includes(movedFrom)
    if (moved && !played.san.includes('x')) {
      if (moved.type === 'q' && devPlayed >= 2 && moveNo <= 12)
        why.push('It brings the queen out early while your knights and bishops are still at home; your opponent can chase it and develop with tempo.')
      else if ('nb'.includes(moved.type) && !fromStart && devPlayed >= 2)
        why.push(`It moves the same ${NAME[moved.type]} twice while ${devPlayed} of your minor pieces haven't moved yet.`)
      else if (moved.type === 'p' && 'abgh'.includes(fromFile) && devPlayed > devBest)
        why.push(`It spends a move on the edge of the board instead of developing a piece.`)
    }
    if (centerControl(afterBest, me) - centerControl(afterPlayed, me) >= 2)
      why.push('It gives up influence over the centre (d4, e4, d5, e5), which your opponent can now take over.')

    // --- What the better move does ---
    const b = new Chess(fen).move({ from: best.uci.slice(0, 2), to: best.uci.slice(2, 4), promotion: best.uci[4] })
    better.push(...strengths(b, me, bookMoves))
    const bl2 = playLine(afterBest, bestLine.slice(1), 7)
    const gain = settled(bl2, me, false) - balance(start, me)
    if (gain >= 1 && !b.captured && before >= 60 * gain) better.push(`wins ${pawnsText(gain)} in Stockfish's line`)
    if (!why.length)
      why.push(
        `There is no single tactic; Stockfish just finds your position less active. The difference is ${(loss / 100).toFixed(1)} pawns.`,
      )
  }

  const bestSentence =
    !same && loss >= 20
      ? `${label(best.san)} is preferred because it ${better.length ? joinAnd(better) : 'keeps your pieces better coordinated'}${
          bestLine.length > 1 ? `. Stockfish's plan: ${playLine(start, bestLine, 8).sans.join(' ')}` : ''
        }.`
      : null

  // A good move: say what it does well.
  let goodSentence = null
  if (same || loss < 20) {
    const m = new Chess(fen).move({ from: played.uci.slice(0, 2), to: played.uci.slice(2, 4), promotion: played.uci[4] })
    const good = strengths(m, me, bookMoves)
    if (good.length) goodSentence = `${label(played.san)} works because it ${joinAnd(good)}.`
  }

  // Compared with the move from your games in this same position.
  let compare = null
  if (gameMove && gameMove.san !== played.san) {
    const diff = after - gameMove.after
    const g = label(gameMove.san)
    const lead = replyTo ? `Compared with ${g}, which your opponents usually played,` : `Compared with ${g} from your games,`
    compare =
      Math.abs(diff) < 20
        ? `${lead} it makes almost no difference (${sign(after)} vs ${sign(gameMove.after)}).`
        : diff > 0
          ? `${lead} this is about ${(diff / 100).toFixed(1)} pawns better (${sign(after)} vs ${sign(gameMove.after)}).`
          : `${lead} this is about ${(-diff / 100).toFixed(1)} pawns worse (${sign(after)} vs ${sign(gameMove.after)}).`
  }


  return { intro, verdict, why: same || loss < 20 ? [] : why, bestSentence, goodSentence, compare }
}

// What a move does well, in short phrases ("develops a new piece").
function strengths(m, me, bookMoves) {
  const out = []
  if (m.san.startsWith('O-O')) out.push('castles, bringing the king to safety and connecting the rooks')
  if (m.captured) out.push(`takes the ${NAME[m.captured]} on ${m.to}`)
  if (m.san.includes('+')) out.push('comes with check')
  if ('nb'.includes(m.piece) && [...START[me].n, ...START[me].b].includes(m.from)) out.push('develops a new piece')
  if (m.piece === 'p' && 'cde'.includes(m.from[0]) && !m.captured) out.push('claims space in the centre')
  if (bookMoves.includes(m.san)) out.push('is also the main theory move')
  return out
}

function joinAnd(list) {
  return list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`
}
