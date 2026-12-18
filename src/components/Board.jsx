// A chess board, drawn by chessground (the same board library Lichess uses).
// React gives us an empty <div>; chessground draws the board inside it.
// Whenever the props change we pass the new position and arrows to it.
import { useEffect, useRef } from 'react'
import { Chess } from 'chess.js'
import { Chessground } from '@lichess-org/chessground'
import '@lichess-org/chessground/assets/chessground.base.css'
import '@lichess-org/chessground/assets/chessground.brown.css'
import '@lichess-org/chessground/assets/chessground.cburnett.css'
import { BOARD_THEMES, boardImage } from '../lib/themes.js'

// Every legal move in the position, in the shape chessground wants:
// Map { 'e2' => ['e3', 'e4'], 'g1' => ['f3', 'h3'], ... }
function legalDests(fen) {
  const dests = new Map()
  for (const m of new Chess(fen).moves({ verbose: true })) {
    if (!dests.has(m.from)) dests.set(m.from, [])
    dests.get(m.from).push(m.to)
  }
  return dests
}

// arrows: [{ uci: 'e2e4', brush: 'green' | 'red' | 'blue' | 'yellow' }]
// onMove(uci): called when you drag or click a piece to a new square.
export default function Board({ fen, orientation = 'white', arrows = [], lastMove, theme = 'brown', onMove }) {
  const el = useRef(null)
  const api = useRef(null)
  const onMoveRef = useRef(onMove)
  useEffect(() => {
    onMoveRef.current = onMove
  }, [onMove])

  useEffect(() => {
    api.current = Chessground(el.current, {
      coordinates: true,
      animation: { enabled: true, duration: 150 },
    })
    return () => api.current?.destroy()
  }, [])

  useEffect(() => {
    const turn = fen.split(' ')[1] === 'w' ? 'white' : 'black'
    api.current?.set({
      fen,
      orientation,
      lastMove,
      turnColor: turn,
      check: new Chess(fen).inCheck(),
      movable: {
        free: false, // only legal moves
        color: onMoveRef.current ? turn : undefined, // either side can move: you explore both
        dests: legalDests(fen),
        showDests: true,
        events: {
          // Pawns that reach the last rank become queens.
          after: (orig, dest) => {
            const piece = new Chess(fen).get(orig)
            const promo = piece?.type === 'p' && (dest[1] === '8' || dest[1] === '1') ? 'q' : ''
            onMoveRef.current?.(orig + dest + promo)
          },
        },
      },
      drawable: {
        autoShapes: arrows
          .filter((a) => a.uci)
          .map((a) => ({ orig: a.uci.slice(0, 2), dest: a.uci.slice(2, 4), brush: a.brush })),
      },
    })
  }, [fen, orientation, arrows, lastMove])

  // Paint the squares in the chosen board colours.
  useEffect(() => {
    const colours = BOARD_THEMES[theme] ?? BOARD_THEMES.brown
    const board = el.current?.querySelector('cg-board')
    if (!board) return
    board.style.backgroundColor = colours.light
    board.style.backgroundImage = boardImage(colours)
  }, [theme])

  return (
    <div className={`board-wrap pieces-${(BOARD_THEMES[theme] ?? BOARD_THEMES.brown).pieces ?? 'normal'}`}>
      <div ref={el} className="board" />
    </div>
  )
}
