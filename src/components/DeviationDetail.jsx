// The right-hand panel: a board showing one deviation point, the moves that
// led there (click any move to step through), and what theory plays instead.
import { useEffect, useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import Board from './Board.jsx'
import { sanToUci } from '../lib/stats.js'
import { explorerMoves } from '../lib/explorer.js'
import { evaluate } from '../lib/engine.js'
import { explainDeviation } from '../lib/explain.js'
import { severity } from '../lib/analyze.js'
import { formatEval } from './format.js'

export default function DeviationDetail({ group, token, boardTheme, depth = 14 }) {
  // How many half-moves into the line the board is showing.
  const [ply, setPly] = useState(group.line.length)
  const [explorer, setExplorer] = useState({ status: 'idle' })

  // Position and last move for the currently selected ply.
  const { fen, lastMove } = useMemo(() => {
    const c = new Chess()
    let last
    for (const san of group.line.slice(0, ply)) {
      const m = c.move(san)
      last = [m.from, m.to]
    }
    return { fen: c.fen(), lastMove: last }
  }, [group, ply])

  const atDeviation = ply === group.line.length
  const arrows = useMemo(() => {
    if (!atDeviation) return []
    const a = group.bookMoves.map((san) => ({ uci: sanToUci(group.fen, san), brush: 'blue' }))
    a.push({ uci: group.best.uci, brush: 'green' })
    if (group.played.uci !== group.best.uci) a.push({ uci: group.played.uci, brush: 'red' })
    return a
  }, [group, atDeviation])

  // Plain-English explanation. Stockfish looks at the position again to get
  // its full lines (the saved results only keep the best move).
  const [explanation, setExplanation] = useState(null)
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const clamp = (x) => Math.max(-1000, Math.min(1000, x))
      const best = await evaluate(group.fen, depth)
      const after = new Chess(group.fen)
      after.move({ from: group.played.uci.slice(0, 2), to: group.played.uci.slice(2, 4), promotion: group.played.uci[4] })
      const reply = await evaluate(after.fen(), depth)
      const bestUci = best.bestMove ?? group.best.uci
      const bestSan = new Chess(group.fen).move({ from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), promotion: bestUci[4] }).san
      const result = explainDeviation({
        fen: group.fen,
        played: group.played,
        best: { san: bestSan, uci: bestUci },
        bookMoves: group.bookMoves,
        bestLine: best.pv,
        replyLine: reply.pv,
        before: clamp(best.score),
        after: clamp(-reply.score),
      })
      if (!cancelled) setExplanation(result)
    })()
    return () => {
      cancelled = true
    }
  }, [group, depth])

  // Ask the Lichess explorer what masters play here (only with a token).
  useEffect(() => {
    if (!token) return setExplorer({ status: 'notoken' })
    let cancelled = false
    setExplorer({ status: 'loading' })
    Promise.all([explorerMoves(group.fen, { db: 'masters', token }), explorerMoves(group.fen, { db: 'lichess', token })])
      .then(([masters, lichess]) => !cancelled && setExplorer({ status: 'ok', masters, lichess }))
      .catch((e) => !cancelled && setExplorer({ status: 'error', message: e.message }))
    return () => {
      cancelled = true
    }
  }, [group, token])

  return (
    <div className="card detail">
      <h2>
        {group.moveNumber}
        {group.color === 'white' ? '.' : '...'} {group.played.san}{' '}
        <span className={`badge ${severity(group.avgLoss)}`}>{severity(group.avgLoss)}</span>
      </h2>
      <p className="muted">{group.opening}</p>

      <Board fen={fen} orientation={group.color} arrows={arrows} lastMove={lastMove} theme={boardTheme} />

      <div className="line">
        <button className={ply === 0 ? 'chip active' : 'chip'} onClick={() => setPly(0)}>
          Start
        </button>
        {group.line.map((san, i) => (
          <button key={i} className={ply === i + 1 ? 'chip active' : 'chip'} onClick={() => setPly(i + 1)}>
            {i % 2 === 0 ? `${i / 2 + 1}. ` : ''}
            {san}
          </button>
        ))}
        <span className="chip next">→ you played {group.played.san}</span>
      </div>

      <ul className="legend">
        <li>
          <span className="dot red" /> You played <b>{group.played.san}</b> ({group.count}× in your games)
        </li>
        <li>
          <span className="dot green" />{' '}
          {group.best.uci === group.played.uci ? (
            <>This is also Stockfish's top choice. Well played.</>
          ) : (
            <>
              Stockfish prefers <b>{group.best.san}</b>
              {group.avgLoss >= 5 && <> — your move costs about {formatEval(group.avgLoss)} pawns</>}
            </>
          )}
        </li>
        {group.bookMoves.length > 0 && (
          <li>
            <span className="dot blue" /> Theory here: <b>{group.bookMoves.join(', ')}</b>
          </li>
        )}
        <li className="muted">
          {group.leftBy === 'you' && 'You were the one who left theory here.'}
          {group.leftBy === 'opponent' && 'Your opponent left theory on the move before; this was your reply.'}
          {group.leftBy === 'nobody' && 'Known theory had just ended; this was your first move on your own.'}
        </li>
      </ul>

      <div className="explain">
        <h3>Why?</h3>
        {!explanation ? (
          <p className="muted small">Stockfish is looking at this position…</p>
        ) : (
          <>
            <p>
              {explanation.intro} {explanation.verdict}
            </p>
            {explanation.why.length > 0 && (
              <ul>
                {explanation.why.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
            {explanation.bestSentence && <p className="better">{explanation.bestSentence}</p>}
          </>
        )}
      </div>

      <ExplorerPanel state={explorer} />

      <details className="games-list">
        <summary>Games with this position ({group.count})</summary>
        <ul>
          {group.games.map((g) => (
            <li key={g.id}>
              <a href={g.url} target="_blank" rel="noreferrer">
                {g.white} vs {g.black}
              </a>{' '}
              <span className={`result ${g.result}`}>{g.result}</span>{' '}
              <span className="muted">{g.date ? new Date(g.date).toLocaleDateString() : ''}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

function ExplorerPanel({ state }) {
  if (state.status === 'notoken')
    return <p className="muted small">Add a free Lichess token in Advanced settings to see what masters play here.</p>
  if (state.status === 'loading') return <p className="muted small">Loading opening explorer…</p>
  if (state.status === 'error') return <p className="error small">{state.message}</p>
  if (state.status !== 'ok') return null
  return (
    <div className="explorer">
      <ExplorerTable title="Masters" data={state.masters} />
      <ExplorerTable title="Lichess 1600+" data={state.lichess} />
    </div>
  )
}

function ExplorerTable({ title, data }) {
  if (!data?.moves.length) return <p className="muted small">{title}: no games from this position.</p>
  return (
    <table className="explorer-table">
      <caption>
        {title} · {data.total.toLocaleString()} games
      </caption>
      <thead>
        <tr>
          <th>Move</th>
          <th>Played</th>
          <th>White / Draw / Black</th>
        </tr>
      </thead>
      <tbody>
        {data.moves.slice(0, 6).map((m) => (
          <tr key={m.uci}>
            <td>
              <b>{m.san}</b>
            </td>
            <td>{Math.round(m.share * 100)}%</td>
            <td>
              <div className="wdb">
                <span className="w" style={{ width: `${m.white * 100}%` }} />
                <span className="d" style={{ width: `${m.draws * 100}%` }} />
                <span className="b" style={{ width: `${m.black * 100}%` }} />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

