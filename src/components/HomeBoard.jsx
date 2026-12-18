// The neon board on the home page: play "Blunder Master", a bot rated −∞.
// After every move you make, Stockfish scores all of the bot's legal moves
// and the bot plays the 3rd-worst one. (With fewer than 3 legal moves it
// plays the worst it has.)
import { useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import Board from './Board.jsx'
import { rankMoves } from '../lib/engine.js'

const NO_ARROWS = []
const BOT_DEPTH = 8

export default function HomeBoard() {
  const [moves, setMoves] = useState([])
  const [youPlay, setYouPlay] = useState('white')
  const [thinking, setThinking] = useState(false)
  const [botNote, setBotNote] = useState(null)
  const gameId = useRef(0) // changes on reset, so an old bot reply is ignored

  const { chess, lastMove } = useMemo(() => {
    const c = new Chess()
    let last
    for (const san of moves) {
      const m = c.move(san)
      last = [m.from, m.to]
    }
    return { chess: c, lastMove: last }
  }, [moves])
  const over = chess.isGameOver()
  const turn = chess.turn() === 'w' ? 'white' : 'black'
  const myTurn = turn === youPlay && !over && !thinking

  // Bot's turn: rank every move and play the 3rd-worst.
  useEffect(() => {
    if (over || turn === youPlay) return
    const id = gameId.current
    const fen = chess.fen()
    setThinking(true)
    rankMoves(fen, BOT_DEPTH).then((ranked) => {
      if (id !== gameId.current) return
      const legal = new Chess(fen).moves({ verbose: true })
      let uci
      if (ranked.length) uci = ranked[Math.min(2, ranked.length - 1)].move
      else uci = legal[0].from + legal[0].to // engine gave nothing: any legal move
      const pick = new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      const bestScore = ranked.at(-1)?.score ?? 0
      const myScore = ranked[Math.min(2, ranked.length - 1)]?.score ?? 0
      setBotNote(
        `Blunder Master found ${ranked.length} moves and picked the 3rd-worst: ${pick.san}` +
          (ranked.length > 1 ? ` (about ${((bestScore - myScore) / 100).toFixed(1)} pawns worse than its best).` : '.'),
      )
      setMoves((m) => [...m, pick.san])
      setThinking(false)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moves, youPlay])

  const onMove = (uci) => {
    try {
      const m = new Chess(chess.fen()).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      setMoves([...moves, m.san])
    } catch {
      // illegal move: ignore
    }
  }
  const reset = (color = youPlay) => {
    gameId.current++
    setThinking(false)
    setBotNote(null)
    setYouPlay(color)
    setMoves([])
  }
  const undo = () => {
    // Take back your last move and the bot's reply.
    gameId.current++
    setThinking(false)
    const back = turn === youPlay ? 2 : 1
    setMoves(moves.slice(0, Math.max(0, moves.length - back)))
  }

  let status
  if (chess.isCheckmate()) status = turn === youPlay ? 'Checkmate… you lost to Blunder Master?!' : 'Checkmate! You beat Blunder Master. 🎉'
  else if (over) status = "It's a draw. Somehow."
  else if (thinking) status = 'Blunder Master is looking for a bad move…'
  else status = `Your move${chess.inCheck() ? ' · check!' : ''}`

  return (
    <div className="home-board">
      <div className="bot-card">
        <span className="bot-avatar">🤪</span>
        <span>
          <b>Blunder Master</b> <span className="bot-rating">rating −∞</span>
          <br />
          <span className="muted small">Always plays the 3rd-worst move. Can you lose?</span>
        </span>
      </div>
      <div className="neon-frame">
        <Board
          key={myTurn ? 'you' : 'bot'}
          fen={chess.fen()}
          orientation={youPlay}
          arrows={NO_ARROWS}
          lastMove={lastMove}
          theme="neon"
          onMove={myTurn ? onMove : undefined}
        />
      </div>
      <div className="home-board-bar">
        <span className="home-status">{status}</span>
        <span className="home-buttons">
          <button className="chip" onClick={undo} disabled={!moves.length}>
            ↶ Undo
          </button>
          <button className="chip" onClick={() => reset(youPlay === 'white' ? 'black' : 'white')}>
            ⇅ Play as {youPlay === 'white' ? 'Black' : 'White'}
          </button>
          <button className="chip" onClick={() => reset()} disabled={!moves.length}>
            ↺ New game
          </button>
        </span>
      </div>
      {botNote && <p className="bot-note small">{botNote}</p>}
      {moves.length > 0 && (
        <p className="home-moves small">{moves.map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${m}` : m)).join(' ')}</p>
      )}
    </div>
  )
}
