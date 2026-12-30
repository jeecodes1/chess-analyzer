// A table of how you do against opponents of different strength.
import { bandOf } from '../lib/ratings.js'
import { points } from '../lib/stats.js'
import { formatEval } from './format.js'

export default function RatingBands({ games }) {
  const bands = new Map()
  for (const g of games) {
    const b = bandOf(g.opponentRating)
    if (!b) continue
    const row = bands.get(b.low) ?? { ...b, games: [], judged: [] }
    row.games.push(g)
    if (g.judged) row.judged.push(g)
    bands.set(b.low, row)
  }
  const rows = [...bands.values()].sort((a, b) => b.low - a.low) // strongest opponents first
  if (!rows.length) return null

  return (
    <div className="card">
      <h2>By opponent rating</h2>
      <p className="muted small">How this selection goes against weaker and stronger opponents.</p>
      <div className="scroll">
        <table className="data stacks">
          <thead>
            <tr>
              <th>Opponent rating</th>
              <th>Games</th>
              <th>Your score</th>
              <th>Move you usually leave the book</th>
              <th>Avg. cost of first move on your own</th>
              <th>Costly moves right after the book</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const score = Math.round((r.games.reduce((s, g) => s + points(g), 0) / r.games.length) * 100)
              const avg = (f) => (r.judged.length ? r.judged.reduce((s, g) => s + f(g), 0) / r.judged.length : null)
              const leave = avg((g) => g.judged.moveNumber)
              const cost = avg((g) => g.judged.loss)
              return (
                <tr key={r.low}>
                  <td>
                    <b>{r.label}</b>
                  </td>
                  <td data-label="Games">{r.games.length}</td>
                  <td data-label="Your score" className={score >= 55 ? 'good' : score <= 45 ? 'bad' : ''}>{score}%</td>
                  <td data-label="Leaves the book at move">{leave == null ? '–' : leave.toFixed(1)}</td>
                  <td data-label="Cost of first own move">{cost == null ? '–' : formatEval(cost)}</td>
                  <td data-label="Costly moves after the book">{r.judged.filter((g) => g.judged.loss >= 100).length}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
