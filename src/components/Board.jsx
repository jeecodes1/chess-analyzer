// A chess board, drawn by chessground (the same board library Lichess uses).
// React gives us an empty <div>; chessground draws the board inside it.
// Whenever the props change we pass the new position and arrows to it.
import { useEffect, useRef } from 'react'
import { Chessground } from '@lichess-org/chessground'
import '@lichess-org/chessground/assets/chessground.base.css'
import '@lichess-org/chessground/assets/chessground.brown.css'
import '@lichess-org/chessground/assets/chessground.cburnett.css'
import { BOARD_THEMES, boardImage } from '../lib/themes.js'

// arrows: [{ uci: 'e2e4', brush: 'green' | 'red' | 'blue' | 'yellow' }]
export default function Board({ fen, orientation = 'white', arrows = [], lastMove, theme = 'brown' }) {
  const el = useRef(null)
  const api = useRef(null)

  useEffect(() => {
    api.current = Chessground(el.current, {
      viewOnly: true,
      coordinates: true,
      animation: { enabled: true, duration: 150 },
    })
    return () => api.current?.destroy()
  }, [])

  useEffect(() => {
    api.current?.set({
      fen,
      orientation,
      lastMove,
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
    <div className="board-wrap">
      <div ref={el} className="board" />
    </div>
  )
}
