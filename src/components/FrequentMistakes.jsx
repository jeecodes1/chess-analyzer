// Your most frequent mistakes, opening by opening.
// A "mistake" here is a move outside theory that cost you at least half a
// pawn on average (an inaccuracy or worse). The same move in the same
// position counts as one repeated mistake, so you see the habits, not
// one-off slips. Openings with the most repeated mistakes come first.
import { useState } from 'react'
import { severity } from '../lib/analyze.js'
import { formatEval } from './format.js'
import MiniBoard from './MiniBoard.jsx'

const MIN_LOSS = 50 // centipawns
const OPENINGS = 5
const PER_OPENING = 3
const OPENED = 5 // shown when you click an opening's name

export default function FrequentMistakes({ groups, onPick, boardTheme }) {
  const [opened, setOpened] = useState(null)
  const bad = groups.filter((g) => g.avgLoss >= MIN_LOSS)
  if (!groups.length) return null
  const byFamily = new Map()
  for (const g of bad) {
    const f = byFamily.get(g.family) ?? { family: g.family, total: 0, list: [] }
    f.total += g.count
    f.list.push(g)
    byFamily.set(g.family, f)
  }
  const families = [...byFamily.values()]
    .sort((a, b) => b.total - a.total)
    .slice(0, OPENINGS)
    .map((f) => {
      const sorted = f.list.sort((a, b) => b.count - a.count || b.avgLoss - a.avgLoss)
      return { ...f, list: sorted.slice(0, f.family === opened ? OPENED : PER_OPENING) }
    })

  return (
    <div className="card freq">
      <h2>Your most frequent mistakes</h2>
      <p className="muted small">
        Your first moves after the book that cost you half a pawn or more, grouped by opening. The number is how many games you played
        that same move in that same position. Click an opening's name to see its top {OPENED}, or a move to study it on the board.
      </p>
      {!families.length && <p className="muted">No repeated mistakes in the games checked so far. Nice!</p>}
      <div className="freq-grid">
        {families.map((f) => (
          <div key={f.family} className={`freq-family ${f.family === opened ? 'opened' : ''}`}>
            <h3>
              <button
                className="freq-open"
                onClick={() => setOpened(f.family === opened ? null : f.family)}
                title={f.family === opened ? 'Show fewer' : `Show your top ${OPENED} mistakes in this opening`}
              >
                {f.family} <span className="muted small">{f.total} mistake{f.total === 1 ? '' : 's'}</span>{' '}
                <span className="freq-toggle">{f.family === opened ? 'Show fewer' : `Show top ${OPENED}`}</span>
              </button>
            </h3>
            <ul>
              {f.list.map((g) => (
                <li key={g.key}>
                  <button className="freq-row" onClick={() => onPick(g.key)}>
                    <MiniBoard
                      moves={[...g.line, g.played.san]}
                      orientation={g.color}
                      theme={boardTheme}
                      size={64}
                    />
                    <span className="freq-text">
                      <b>
                        {g.moveNumber}
                        {g.color === 'white' ? '.' : '...'} {g.played.san}
                      </b>{' '}
                      <span className="freq-count">{g.count}×</span>
                      <br />
                      <span className="small">
                        Better <span className="lit-move">{g.best?.san ?? '?'}</span> Costs {formatEval(g.avgLoss)} pawns{' '}
                        <span className={`badge ${severity(g.avgLoss)}`}>{severity(g.avgLoss)}</span>
                      </span>
                      <br />
                      <span className="muted small opening-name">{g.opening}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
