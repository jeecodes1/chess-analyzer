// "Masters who play your openings": under the Top repertoires table.
import { useEffect, useState } from 'react'
import { FAMOUS_PLAYERS, mastersForLine } from '../lib/masters.js'

function MasterCard({ row, token }) {
  const [state, setState] = useState({ status: token ? 'loading' : 'notoken' })
  useEffect(() => {
    if (!token) return
    let cancelled = false
    const names = [`${row.family}: ${row.mainVar}`, row.family]
    mastersForLine(names, row.color, token)
      .then((r) => !cancelled && setState(r ? { status: 'ok', ...r } : { status: 'none' }))
      .catch((e) => !cancelled && setState({ status: 'error', message: e.message }))
    return () => {
      cancelled = true
    }
  }, [row.family, row.mainVar, row.color, token])

  const famous = FAMOUS_PLAYERS[row.family]
  return (
    <div className="master-card">
      <h3>
        <span className={`side ${row.color}`}>{row.color === 'white' ? 'White' : 'Black'}</span> {row.family}
      </h3>
      {state.status === 'ok' && (
        <>
          <p className="muted small">
            {state.name} · {state.total.toLocaleString()} master games. Most games with {row.color} among the{' '}
            {state.sample} highest-rated ones:
          </p>
          <ol className="master-list">
            {state.players.map((p) => (
              <li key={p.name}>
                <b>{p.name}</b> <span className="muted small">{p.games} game{p.games === 1 ? '' : 's'} · peak {p.best}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {state.status === 'loading' && <p className="muted small">Asking the Lichess masters database…</p>}
      {state.status === 'error' && <p className="error small">{state.message}</p>}
      {famous && (
        <p className="small">
          <span className="muted">Famous players of this opening: </span>
          {famous.join(', ')}
        </p>
      )}
      {!famous && state.status !== 'ok' && <p className="muted small">No famous-player notes for this opening yet.</p>}
    </div>
  )
}

export default function MastersPanel({ rows, token }) {
  if (!rows.length) return null
  return (
    <div className="masters">
      <h3 className="masters-title">Masters who play your top openings</h3>
      {!token && (
        <p className="muted small">
          Add a free Lichess token in Advanced settings to see which masters have played each line most, counted from
          the Lichess masters database.
        </p>
      )}
      <div className="master-grid">
        {rows.map((r) => (
          <MasterCard key={r.color + r.family} row={r} token={token} />
        ))}
      </div>
    </div>
  )
}
