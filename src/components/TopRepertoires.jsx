// Your two most-played openings as White and as Black, side by side.
// Click a row to filter everything else on the page to that opening.
import { familyOf, variationOf } from '../lib/analyze.js'
import { points } from '../lib/stats.js'
import { formatEval } from './format.js'
import MastersPanel from './MastersPanel.jsx'

function top(games, color) {
  const byFamily = {}
  for (const g of games.filter((g) => g.playerColor === color)) (byFamily[familyOf(g.opening.name)] ??= []).push(g)
  return Object.entries(byFamily)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 2)
    .map(([family, list]) => {
      const vars = {}
      for (const g of list) vars[variationOf(g.opening.name)] = (vars[variationOf(g.opening.name)] ?? 0) + 1
      const [mainVar, mainVarCount] = Object.entries(vars).sort((a, b) => b[1] - a[1])[0]
      const judged = list.filter((g) => g.judged)
      const rated = list.filter((g) => g.opponentRating)
      return {
        color,
        family,
        mainVar,
        mainVarCount,
        games: list.length,
        wins: list.filter((g) => g.result === 'win').length,
        draws: list.filter((g) => g.result === 'draw').length,
        losses: list.filter((g) => g.result === 'loss').length,
        score: Math.round((list.reduce((s, g) => s + points(g), 0) / list.length) * 100),
        avgOpp: rated.length ? Math.round(rated.reduce((s, g) => s + g.opponentRating, 0) / rated.length) : null,
        checked: judged.length,
        avgLeave: judged.length ? (judged.reduce((s, g) => s + g.judged.moveNumber, 0) / judged.length).toFixed(1) : null,
        avgCost: judged.length ? judged.reduce((s, g) => s + g.judged.loss, 0) / judged.length : null,
      }
    })
}

export default function TopRepertoires({ games, onPick, token }) {
  const rows = [...top(games, 'white'), ...top(games, 'black')]
  if (!rows.length) return null
  return (
    <div className="card">
      <h2>Your top repertoires</h2>
      <p className="muted small">
        Your two most-played openings with each colour, out of {games.length} analysed games. Click one to focus on it.
      </p>
      <div className="scroll">
        <table className="data top-rep stacks">
          <thead>
            <tr>
              <th>As</th>
              <th>Opening</th>
              <th>Games</th>
              <th>Win / Draw / Loss</th>
              <th>Score</th>
              <th>Avg. opponent</th>
              <th>Leave the book (avg. move)</th>
              <th>Avg. cost</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.color + r.family} className="clickable" onClick={() => onPick(r.color, r.family)}>
                <td>
                  <span className={`side ${r.color}`}>{r.color === 'white' ? 'White' : 'Black'}</span>
                </td>
                <td>
                  <b>{r.family}</b>
                  <div className="muted small">
                    mostly {r.mainVar} ({r.mainVarCount})
                  </div>
                </td>
                <td data-label="Games">{r.games}</td>
                <td data-label="Win / Draw / Loss">
                  {r.wins} / {r.draws} / {r.losses}
                </td>
                <td data-label="Score" className={r.score >= 55 ? 'good' : r.score <= 45 ? 'bad' : ''}>{r.score}%</td>
                <td data-label="Average opponent">{r.avgOpp ?? '–'}</td>
                <td data-label="Leaves the book at move">{r.avgLeave ?? <span className="muted small">not checked</span>}</td>
                <td data-label="Average cost">{r.avgCost == null ? '–' : formatEval(r.avgCost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <MastersPanel rows={rows} token={token} />
    </div>
  )
}
