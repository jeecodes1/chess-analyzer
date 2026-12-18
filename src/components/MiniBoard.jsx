// A small, static board picture (no engine, no moves): used in the
// repertoire tree. It borrows chessground's piece images through the
// "cg-wrap" class, so the pieces look the same as on the big board.
import { useMemo } from 'react'
import { Chess } from 'chess.js'
import { BOARD_THEMES, boardImage } from '../lib/themes.js'

const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }

export default function MiniBoard({ moves = [], orientation = 'white', theme = 'brown', size = 96 }) {
  const { pieces, last } = useMemo(() => {
    const c = new Chess()
    let lastMove = null
    for (const san of moves) {
      try {
        lastMove = c.move(san)
      } catch {
        break
      }
    }
    return { pieces: c.board().flat().filter(Boolean), last: lastMove }
  }, [moves])
  const colours = BOARD_THEMES[theme] ?? BOARD_THEMES.brown
  // Square name -> position in % (from the top-left corner as you look at it)
  const pos = (sq) => {
    const f = sq.charCodeAt(0) - 97
    const r = Number(sq[1]) - 1
    return orientation === 'white' ? { left: f * 12.5, top: (7 - r) * 12.5 } : { left: (7 - f) * 12.5, top: r * 12.5 }
  }
  return (
    <div
      className={`mini-board cg-wrap pieces-${colours.pieces ?? 'normal'}`}
      style={{ width: size, height: size, backgroundImage: boardImage(colours) }}
      aria-label={`Position after ${moves.join(' ') || 'the start'}`}
      role="img"
    >
      {last &&
        [last.from, last.to].map((sq) => (
          <span key={sq} className="mini-last" style={{ left: `${pos(sq).left}%`, top: `${pos(sq).top}%` }} />
        ))}
      {pieces.map((p) => (
        <piece
          key={p.square}
          class={`${NAMES[p.type]} ${p.color === 'w' ? 'white' : 'black'}`}
          style={{ left: `${pos(p.square).left}%`, top: `${pos(p.square).top}%` }}
        />
      ))}
    </div>
  )
}
