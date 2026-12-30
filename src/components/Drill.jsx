// "Drill my mistakes": a quiz made from your own games.
// Each question is a position where you once left theory with a costly move.
// You try to find a better move on the board:
//   - Stockfish's best move: correct, the mistake counts as fixed.
//   - Another move that loses less than LOSS_OK: also counts as fixed.
//   - The move you played in your games: "that's your old habit", try again.
//   - Anything else: Stockfish says how much it costs, try again.
// Fixed mistakes are remembered in this browser (localStorage), so next
// time the quiz starts with the ones you haven't fixed yet.
import { useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import Board from './Board.jsx'
import { evaluate } from '../lib/engine.js'
import { load, save } from '../lib/storage.js'
import { formatEval } from './format.js'

const MIN_LOSS = 50 // only mistakes that cost half a pawn or more
const LOSS_OK = 40 // a move within 0.4 pawns of the best move also counts
const NO_ARROWS = []

export default function Drill({ groups, boardTheme, depth = 14 }) {
  const [fixed, setFixedState] = useState(() => load('drillFixed', {}))
  const setFixed = (f) => {
    setFixedState(f)
    save('drillFixed', f)
  }
  // The order is fixed when the page opens: unfixed first, then most costly.
  const [startFixed] = useState(fixed)
  const list = useMemo(
    () =>
      groups
        .filter((g) => g.avgLoss >= MIN_LOSS && g.best?.uci)
        .sort((a, b) => !!startFixed[a.key] - !!startFixed[b.key] || b.count * b.avgLoss - a.count * a.avgLoss),
    [groups, startFixed],
  )
  const [index, setIndex] = useState(0)
  const [attempt, setAttempt] = useState(0) // changes to put the pieces back
  const [result, setResult] = useState(null) // { kind, text, arrow }
  const [checking, setChecking] = useState(false)
  const [resetArmed, setResetArmed] = useState(false)

  if (!list.length)
    return (
      <div className="card muted">
        No costly mistakes to drill in this selection yet. Load your games (or check more of them with Stockfish) and come
        back.
      </div>
    )

  const q = list[index % list.length]
  const orientation = q.color === 'white' ? 'white' : 'black'
  const done = list.filter((g) => fixed[g.key]).length
  const evalBefore = q.games[0]?.judged?.evalBefore

  const next = () => {
    setIndex(index + 1)
    setResult(null)
    setAttempt(attempt + 1)
  }
  const retry = () => {
    setResult(null)
    setAttempt(attempt + 1)
  }
  const markFixed = () => setFixed({ ...fixed, [q.key]: Date.now() })

  async function onMove(uci) {
    const chess = new Chess(q.fen)
    let move
    try {
      move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
    } catch {
      return
    }
    if (move.lan === q.best.uci) {
      markFixed()
      return setResult({ kind: 'good', text: `${move.san} is Stockfish's best move here. Fixed!`, arrow: move.lan })
    }
    if (move.lan === q.played.uci)
      return setResult({
        kind: 'bad',
        text: `${move.san} is the move you played in your games. That's the habit we're breaking. Try another one.`,
        arrow: move.lan,
      })
    setChecking(true)
    const reply = await evaluate(chess.fen(), Math.min(depth, 14))
    setChecking(false)
    const score = -reply.score // back to your point of view
    const loss = evalBefore == null ? null : Math.max(0, evalBefore - score)
    if (loss != null && loss < LOSS_OK) {
      markFixed()
      setResult({
        kind: 'good',
        text: `${move.san} works too: only ${formatEval(loss)} pawns worse than the best move (${q.best.san}). Fixed!`,
        arrow: move.lan,
      })
    } else {
      setResult({
        kind: 'bad',
        text: `${move.san} still costs you about ${formatEval(loss ?? 0)} pawns compared with the best move. Try again.`,
        arrow: move.lan,
      })
    }
  }

  const arrows = result?.kind === 'answer' ? [{ uci: q.best.uci, brush: 'green' }] : result ? [{ uci: result.arrow, brush: result.kind === 'good' ? 'green' : 'red' }] : NO_ARROWS
  const canMove = !result && !checking

  return (
    <div className="card drill">
      <div className="drill-head">
        <span className="drill-count">
          Question {(index % list.length) + 1} of {list.length}
        </span>
        <span className="drill-score">
          {done} of {list.length} fixed
        </span>
      </div>
      <div className="bar">
        <span style={{ width: `${(done / list.length) * 100}%` }} />
      </div>
      <div className="drill-body">
        <div className="drill-board">
          <Board
            key={`${q.key}-${attempt}`}
            fen={q.fen}
            orientation={orientation}
            arrows={arrows}
            theme={boardTheme}
            onMove={canMove ? onMove : undefined}
          />
        </div>
        <div className="drill-side">
          <p className="drill-opening opening-name">{q.opening}</p>
          <p>
            You are <b>{q.color === 'white' ? 'White' : 'Black'}</b>, move {q.moveNumber}. In{' '}
            <b>
              {q.count} game{q.count > 1 ? 's' : ''}
            </b>{' '}
            you played <b className="bad-move">{q.played.san}</b> here, which cost you about {formatEval(q.avgLoss)} pawns.
          </p>
          <p className="drill-ask">Find a better move on the board.</p>
          {fixed[q.key] && !result && <p className="muted small">You fixed this one before. Do it again for practice.</p>}
          {checking && <p className="muted">Stockfish is checking your move…</p>}
          {result && result.kind !== 'answer' && <p className={`drill-result ${result.kind}`}>{result.text}</p>}
          {result?.kind === 'answer' && (
            <p className="drill-result answer">
              The best move is <span className="lit-move">{q.best.san}</span> (green arrow). Try it next time this comes up.
            </p>
          )}
          <div className="drill-buttons">
            {result?.kind === 'bad' && (
              <button className="secondary" onClick={retry}>
                Try again
              </button>
            )}
            {(!result || result.kind === 'bad') && (
              <button className="secondary" onClick={() => setResult({ kind: 'answer' })} disabled={checking}>
                Show answer
              </button>
            )}
            <button className="primary" onClick={next} disabled={checking}>
              {result?.kind === 'good' ? 'Next question' : 'Skip'}
            </button>
          </div>
          {done > 0 && (
            <button
              className="chip drill-reset"
              onClick={() => {
                if (resetArmed) {
                  setFixed({})
                  setResetArmed(false)
                } else setResetArmed(true)
              }}
            >
              {resetArmed ? 'Click again to forget all fixed ones' : 'Start over (forget fixed ones)'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
