// A plain chess board for two people on one device: White moves, then Black,
// and so on. No engine help, so it's a fair game.
import { useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import Board from './Board.jsx'

function status(c) {
  const side = c.turn() === 'w' ? 'White' : 'Black'
  const other = c.turn() === 'w' ? 'Black' : 'White'
  if (c.isCheckmate()) return { over: true, text: `Checkmate! ${other} wins.` }
  if (c.isStalemate()) return { over: true, text: `Stalemate: ${side} has no legal move. It's a draw.` }
  if (c.isInsufficientMaterial()) return { over: true, text: 'Draw: neither side has enough pieces left to checkmate.' }
  if (c.isThreefoldRepetition()) return { over: true, text: 'Draw by threefold repetition.' }
  if (c.isDraw()) return { over: true, text: 'Draw by the 50-move rule.' }
  return { over: false, text: `${side} to move${c.inCheck() ? ' (in check!)' : ''}.` }
}

const NO_ARROWS = []

export default function TwoPlayerBoard({ boardTheme }) {
  const [moves, setMoves] = useState([]) // SAN moves played so far
  const [ply, setPly] = useState(0) // how many of them are shown (for stepping back)
  const [autoFlip, setAutoFlip] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const [result, setResult] = useState(null) // resign / agreed draw

  const { chess, lastMove } = useMemo(() => {
    const c = new Chess()
    let last
    for (const san of moves.slice(0, ply)) {
      const m = c.move(san)
      last = [m.from, m.to]
    }
    return { chess: c, lastMove: last }
  }, [moves, ply])
  const fen = chess.fen()
  const state = status(chess)
  const live = ply === moves.length && !state.over && !result
  const turn = chess.turn() === 'w' ? 'white' : 'black'
  const base = flipped ? 'black' : 'white'
  const orientation = autoFlip ? turn : base

  const onMove = (uci) => {
    if (!live) return
    const c = new Chess(fen)
    try {
      const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      setMoves([...moves, m.san])
      setPly(ply + 1)
    } catch {
      // not a legal move: ignore
    }
  }
  const newGame = () => {
    setMoves([])
    setPly(0)
    setResult(null)
  }
  const undo = () => {
    if (!moves.length) return
    setMoves(moves.slice(0, -1))
    setPly(moves.length - 1)
    setResult(null)
  }

  const pairs = []
  for (let i = 0; i < moves.length; i += 2) pairs.push([moves[i], moves[i + 1]])

  return (
    <div className="two-player">
      <div className="tp-board">
        <Board
          key={boardTheme + (live ? '-live' : '-done')}
          fen={fen}
          orientation={orientation}
          arrows={NO_ARROWS}
          lastMove={lastMove}
          theme={boardTheme}
          onMove={live ? onMove : undefined}
        />
      </div>
      <div className="tp-side">
        <p className={`tp-status ${state.over || result ? 'over' : ''}`}>{result ?? state.text}</p>
        {ply < moves.length && !result && (
          <p className="muted small">You're looking at an earlier move. Press ▶ or "Back to now" to keep playing.</p>
        )}
        <div className="tp-buttons">
          <button className="chip" onClick={newGame}>New game</button>
          <button className="chip" onClick={undo} disabled={!moves.length}>↶ Undo</button>
          <button className="chip" onClick={() => setFlipped((f) => !f)} disabled={autoFlip}>⇅ Flip board</button>
          <label className="chip tp-check">
            <input type="checkbox" checked={autoFlip} onChange={(e) => setAutoFlip(e.target.checked)} /> Turn board after each move
          </label>
        </div>
        <div className="tp-buttons">
          <button className="chip" onClick={() => setPly(0)} disabled={!ply}>⏮</button>
          <button className="chip" onClick={() => setPly(Math.max(0, ply - 1))} disabled={!ply}>◀</button>
          <button className="chip" onClick={() => setPly(Math.min(moves.length, ply + 1))} disabled={ply === moves.length}>▶</button>
          <button className="chip" onClick={() => setPly(moves.length)} disabled={ply === moves.length}>Back to now</button>
        </div>
        {!state.over && !result && moves.length > 0 && (
          <div className="tp-buttons">
            <button className="chip" onClick={() => setResult(`${turn === 'white' ? 'White' : 'Black'} resigned. ${turn === 'white' ? 'Black' : 'White'} wins.`)}>
              🏳 {turn === 'white' ? 'White' : 'Black'} resigns
            </button>
            <button className="chip" onClick={() => setResult('Draw agreed.')}>🤝 Agree a draw</button>
          </div>
        )}
        <ol className="tp-moves">
          {pairs.map(([w, b], i) => (
            <li key={i}>
              <button className={`tp-move ${ply === i * 2 + 1 ? 'active' : ''}`} onClick={() => setPly(i * 2 + 1)}>{w}</button>
              {b && <button className={`tp-move ${ply === i * 2 + 2 ? 'active' : ''}`} onClick={() => setPly(i * 2 + 2)}>{b}</button>}
            </li>
          ))}
        </ol>
        {moves.length > 0 && (
          <button className="chip" onClick={() => navigator.clipboard?.writeText(pgnOf(moves))}>
            📋 Copy moves (PGN)
          </button>
        )}
      </div>
    </div>
  )
}

function pgnOf(moves) {
  const c = new Chess()
  for (const m of moves) c.move(m)
  return c.pgn()
}
