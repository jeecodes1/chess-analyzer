// Every game in the current selection, sortable. Click a row to see its
// deviation on the board above.
import { useState } from 'react'
import { severity } from '../lib/analyze.js'
import { formatEval } from './format.js'
import { speedOf } from '../lib/speed.js'

const COLUMNS = {
  rating: { label: 'Opponent rating', get: (g) => g.opponentRating ?? -1 },
  date: { label: 'Date', get: (g) => (g.date ? new Date(g.date).getTime() : 0) },
  cost: { label: 'Cost', get: (g) => g.judged?.loss ?? -1 },
  move: { label: 'Left theory', get: (g) => (g.deviation ? g.deviation.ply : 999) },
}

export default function GameTable({ games, onPick }) {
  const [sort, setSort] = useState({ by: 'rating', desc: true })
  const [shown, setShown] = useState(50)

  const sorted = [...games].sort((a, b) => {
    const d = COLUMNS[sort.by].get(a) - COLUMNS[sort.by].get(b)
    return sort.desc ? -d : d
  })
  const header = (key) => (
    <th>
      <button
        className="sort"
        onClick={() => setSort({ by: key, desc: sort.by === key ? !sort.desc : true })}
        aria-label={`Sort by ${COLUMNS[key].label}`}
      >
        {COLUMNS[key].label} {sort.by === key ? (sort.desc ? '▼' : '▲') : ''}
      </button>
    </th>
  )

  return (
    <div className="card">
      <h2>Games ({games.length})</h2>
      <p className="muted small">Click a column title to sort. Click a game to show it on the board.</p>
      <div className="scroll">
        <table className="data games">
          <thead>
            <tr>
              {header('rating')}
              <th>Opponent</th>
              <th>Result</th>
              <th>Time control</th>
              <th>Variation</th>
              {header('move')}
              <th>Your move</th>
              {header('cost')}
              {header('date')}
            </tr>
          </thead>
          <tbody>
            {sorted.slice(0, shown).map((g) => {
              const j = g.judged
              const d = g.deviation
              return (
                <tr key={g.id} onClick={() => j && onPick(g)} className={j ? 'clickable' : ''}>
                  <td className="g-rating">
                    <b>{g.opponentRating ?? '–'}</b>
                  </td>
                  <td className="g-opponent">
                    {g.url?.startsWith('http') ? (
                      <a href={g.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                        {g.playerColor === 'white' ? g.black : g.white}
                      </a>
                    ) : g.playerColor === 'white' ? (
                      g.black
                    ) : (
                      g.white
                    )}{' '}
                    <span className="muted small">({g.playerColor === 'white' ? 'you White' : 'you Black'})</span>
                  </td>
                  <td className="g-result">
                    <span className={`result ${g.result}`}>{g.result}</span>
                  </td>
                  <td className="g-speed small">{speedOf(g)}</td>
                  <td className="g-opening">{g.opening.name.split(':')[1]?.trim() || g.opening.name}</td>
                  <td className="g-left">
                    {d ? `move ${Math.floor(d.ply / 2) + 1}` : '–'}
                    {d && <span className="muted small"> ({d.leftBy === 'nobody' ? 'theory ended' : d.leftBy})</span>}
                  </td>
                  <td className="g-move">{j ? `${j.moveNumber}${g.playerColor === 'white' ? '.' : '...'} ${j.played.san}` : '–'}</td>
                  <td className="g-cost">
                    {j ? (
                      <>
                        {formatEval(j.loss)} <span className={`badge ${severity(j.loss)}`}>{severity(j.loss)}</span>
                      </>
                    ) : (
                      <span className="muted small">{g.judgedWith ? 'stayed in theory' : 'not checked yet'}</span>
                    )}
                  </td>
                  <td className="g-date muted small">{g.date ? new Date(g.date).toLocaleDateString() : ''}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {shown < sorted.length && (
        <button className="secondary more" onClick={() => setShown(shown + 100)}>
          Show more ({sorted.length - shown} left)
        </button>
      )}
    </div>
  )
}
