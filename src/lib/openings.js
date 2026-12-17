// Opening theory ("the book").
//
// public/openings.tsv is the open-source list of named openings that Lichess
// uses (github.com/lichess-org/chess-openings, CC0 licence). Each row is
// ECO code, opening name, and the moves of that line in PGN.
//
// We replay every line once with chess.js and remember every position we pass
// through. The result is a map:  position key -> { name, eco, bookMoves }
//   - name/eco: the most specific opening name for that exact position
//   - bookMoves: the moves that theory continues with from this position
import { Chess } from 'chess.js'
import { positionKey } from './positionKey.js'

let bookPromise = null

export function loadBook() {
  if (!bookPromise) bookPromise = buildBook()
  return bookPromise
}

async function buildBook() {
  const res = await fetch(`${import.meta.env?.BASE_URL ?? "/"}openings.tsv`)
  const text = await res.text()
  const book = new Map()
  const rows = text.trim().split('\n').slice(1) // skip the header row

  for (const row of rows) {
    const [eco, name, pgn] = row.split('\t')
    // "1. e4 c6 2. d4 d5" -> ["e4", "c6", "d4", "d5"]
    const sans = pgn.split(/\s+/).filter((t) => !/^\d+\.$/.test(t))
    const chess = new Chess()
    for (let i = 0; i < sans.length; i++) {
      const key = positionKey(chess)
      const entry = book.get(key) ?? { bookMoves: new Set() }
      entry.bookMoves.add(sans[i])
      book.set(key, entry)
      chess.move(sans[i])
    }
    // The final position of the line carries the line's name.
    const key = positionKey(chess)
    const entry = book.get(key) ?? { bookMoves: new Set() }
    entry.name = name
    entry.eco = eco
    entry.depth = sans.length
    book.set(key, entry)
  }
  return book
}
