// The right-hand panel: a playable board showing one deviation point, the
// moves that led there (click any move to step through), live engine
// evaluation, and what theory plays instead.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import Board from './Board.jsx'
import EvalBar from './EvalBar.jsx'
import { scoreText } from '../lib/evalScore.js'
import { analyse, stopAnalysis } from '../lib/liveEngine.js'
import { sanToUci } from '../lib/stats.js'
import { explorerMoves } from '../lib/explorer.js'
import { evaluate } from '../lib/engine.js'
import { explainDeviation } from '../lib/explain.js'
import { severity } from '../lib/analyze.js'
import { formatEval } from './format.js'
import OpeningIdea from './OpeningIdea.jsx'
import { ChevronLeft, ChevronRight, FlipVertical2 } from 'lucide-react'
import AnalysisCounter from './AnalysisCounter.jsx'

export default function DeviationDetail({ group, token, boardTheme, depth = 14, allGames = [] }) {
  // The moves on the board: the game up to the deviation, plus any moves you
  // try yourself. `ply` = how many of them are currently played on the board.
  const [moves, setMoves] = useState(group.line)
  const [ply, setPly] = useState(group.line.length)
  const [explorer, setExplorer] = useState({ status: 'idle' })
  const [live, setLive] = useState(null) // the always-on engine's latest lines
  // Flipped = look at the board (and the "Why?") from your opponent's side.
  const [flipped, setFlipped] = useState(false)
  const myColor = group.color
  const theirColor = myColor === 'white' ? 'black' : 'white'
  const orientation = flipped ? theirColor : myColor

  // Position and last move for the currently selected ply.
  const { fen, lastMove } = useMemo(() => {
    const c = new Chess()
    let last
    for (const san of moves.slice(0, ply)) {
      const m = c.move(san)
      last = [m.from, m.to]
    }
    return { fen: c.fen(), lastMove: last }
  }, [moves, ply])

  // You moved a piece on the board (or clicked an engine line).
  const onMove = useCallback(
    (uci) => {
      let san
      try {
        san = new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san
      } catch {
        return
      }
      // Same move as the one already next in the list: just step forward.
      if (moves[ply] === san) return setPly(ply + 1)
      setMoves([...moves.slice(0, ply), san])
      setPly(ply + 1)
    },
    [fen, moves, ply],
  )

  // Keep the engine connected: re-analyse every time the position changes.
  useEffect(() => {
    setLive(null)
    analyse(fen, (update) => update.fen === fen && setLive(update))
  }, [fen])
  useEffect(() => () => stopAnalysis(), [])

  // On phones the moves are one sideways-scrolling row: keep the current one in sight.
  const strip = useRef(null)
  useEffect(() => {
    const row = strip.current
    const chip = row?.querySelector('.active')
    if (chip) row.scrollLeft = chip.offsetLeft - row.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2
  }, [ply, moves])

  // Left/right arrow keys step through the moves.
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return
      if (e.key === 'ArrowLeft') setPly((p) => Math.max(0, p - 1))
      if (e.key === 'ArrowRight') setPly((p) => Math.min(moves.length, p + 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [moves.length])

  const onOriginalLine = moves.slice(0, ply).every((san, i) => group.line[i] === san)
  const atDeviation = onOriginalLine && ply === group.line.length
  const explored = moves.length !== group.line.length || !onOriginalLine
  const arrows = useMemo(() => {
    if (atDeviation) {
      const a = group.bookMoves.map((san) => ({ uci: sanToUci(group.fen, san), brush: 'blue' }))
      a.push({ uci: group.best.uci, brush: 'green' })
      if (group.played.uci !== group.best.uci) a.push({ uci: group.played.uci, brush: 'red' })
      return a
    }
    // Anywhere else: the live engine's favourite move.
    const top = live?.lines?.[0]?.pv?.[0]
    return top ? [{ uci: top, brush: 'paleGreen' }] : []
  }, [group, atDeviation, live])

  // Engine lines in normal notation, e.g. "Nf3 Nc6 Bb5"
  const engineLines = useMemo(() => {
    if (!live) return []
    return live.lines.map((l) => {
      const c = new Chess(fen)
      const sans = []
      for (const uci of l.pv.slice(0, 10)) {
        try {
          sans.push(c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san)
        } catch {
          break
        }
      }
      return { ...l, sans }
    })
  }, [live, fen])
  const startNumber = Number(fen.split(' ')[5])
  const whiteToMove = fen.split(' ')[1] === 'w'

  // The move to explain: the one from your games, or, once you try your own
  // move on the board, that move (compared with Stockfish's best and with the
  // move from your games in the same position).
  const target = useMemo(() => {
    if ((onOriginalLine || ply === 0) && flipped) {
      // Your opponent's side: their best answer to your move, compared with
      // what your opponents most often actually played.
      const c = new Chess(group.fen)
      c.move(group.played.san)
      const counts = {}
      for (const g of group.games) {
        const san = g.moves?.[group.line.length + 1]
        if (san) counts[san] = (counts[san] ?? 0) + 1
      }
      const gameSan = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
      return { fen: c.fen(), played: null, bookMoves: [], tried: false, reply: true, gameSan }
    }
    if (onOriginalLine || ply === 0) {
      return { fen: group.fen, played: group.played, bookMoves: group.bookMoves, tried: false, gameSan: null }
    }
    const c = new Chess()
    for (const san of moves.slice(0, ply - 1)) c.move(san)
    const before = c.fen()
    const m = c.move(moves[ply - 1])
    const prefix = moves.slice(0, ply - 1).every((san, i) => group.line[i] === san)
    const atDev = prefix && ply - 1 === group.line.length
    const gameSan = prefix ? (atDev ? group.played.san : group.line[ply - 1]) : null
    return {
      fen: before,
      played: { san: m.san, uci: m.from + m.to + (m.promotion ?? '') },
      bookMoves: atDev ? group.bookMoves : [],
      tried: true,
      gameSan,
    }
  }, [group, moves, ply, onOriginalLine, flipped])
  const targetKey = `${target.fen}|${target.played?.uci ?? 'reply'}`

  // Plain-English explanation. Stockfish looks at the position again to get
  // its full lines (the saved results only keep the best move).
  const [explanation, setExplanation] = useState(null)
  useEffect(() => {
    let cancelled = false
    setExplanation(null)
    ;(async () => {
      const clamp = (x) => Math.max(-1000, Math.min(1000, x))
      const { fen: f, bookMoves, tried, gameSan, reply: isReply } = target
      let { played } = target
      const toUci = (m) => m.from + m.to + (m.promotion ?? '')
      const best = await evaluate(f, depth)
      if (cancelled) return
      if (isReply) {
        if (!best.bestMove) return setExplanation({ intro: 'There is no move to answer with here.', verdict: '', why: [] })
        const m = new Chess(f).move({ from: best.bestMove.slice(0, 2), to: best.bestMove.slice(2, 4), promotion: best.bestMove[4] })
        played = { san: m.san, uci: toUci(m) }
      }
      const after = new Chess(f)
      after.move({ from: played.uci.slice(0, 2), to: played.uci.slice(2, 4), promotion: played.uci[4] })
      const reply = await evaluate(after.fen(), depth)
      if (cancelled) return
      let gameMove = null
      if (gameSan && gameSan !== played.san) {
        const g = new Chess(f)
        g.move(gameSan)
        const gEval = await evaluate(g.fen(), depth)
        if (cancelled) return
        gameMove = { san: gameSan, after: clamp(-gEval.score) }
      }
      const bestUci = best.bestMove ?? played.uci
      const bestSan = new Chess(f).move({ from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), promotion: bestUci[4] })
      const result = explainDeviation({
        fen: f,
        played,
        best: { san: bestSan.san, uci: toUci(bestSan) },
        bookMoves,
        bestLine: best.pv,
        replyLine: reply.pv,
        before: clamp(best.score),
        after: clamp(-reply.score),
        tried,
        gameMove,
        replyTo: isReply ? `${group.moveNumber}${group.color === 'white' ? '.' : '...'}${group.played.san}` : null,
      })
      result.replySan = played.san
      if (!cancelled) setExplanation(result)
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, depth])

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
      <p className="opening-name">{group.opening}</p>

      <div className="detail-cols">
        <div className="detail-board">
          <div className="board-row">
            <EvalBar score={live?.lines?.[0]} orientation={orientation} />
            <Board
              fen={fen}
              orientation={orientation}
              arrows={arrows}
              lastMove={lastMove}
              theme={boardTheme}
              onMove={onMove}
            />
            <EvalBar score={live?.lines?.[0]} orientation={orientation} />
          </div>

          <div className="line move-strip" ref={strip}>
            <button className={ply === 0 ? 'chip active' : 'chip'} onClick={() => setPly(0)}>
              Start
            </button>
            {moves.map((san, i) => (
              <button
                key={i}
                className={`chip ${ply === i + 1 ? 'active' : ''} ${group.line[i] !== san || i >= group.line.length ? 'variation' : ''}`}
                onClick={() => setPly(i + 1)}
              >
                {i % 2 === 0 ? `${i / 2 + 1}. ` : ''}
                {san}
              </button>
            ))}
            {!explored && <span className="chip next">you played {group.played.san}</span>}
          </div>
          <div className="line board-controls">
            <button className="chip step" onClick={() => setPly(Math.max(0, ply - 1))} disabled={ply === 0} aria-label="Back one move">
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button className="chip step" onClick={() => setPly(Math.min(moves.length, ply + 1))} disabled={ply === moves.length} aria-label="Forward one move">
              <ChevronRight size={18} aria-hidden="true" />
            </button>
            <button
              className={`chip flip ${flipped ? 'active' : ''}`}
              onClick={() => setFlipped((f) => !f)}
              title="Turn the board around and explain the position from the other side"
            >
              <FlipVertical2 size={14} aria-hidden="true" /> Flip <span className="flip-side">({flipped ? `${theirColor === 'white' ? 'White' : 'Black'}'s view` : 'your view'})</span>
            </button>
            {explored && (
              <button
                className="chip reset"
                onClick={() => {
                  setMoves(group.line)
                  setPly(group.line.length)
                }}
              >
                Back to game
              </button>
            )}
          </div>
          <AnalysisCounter games={allGames} />
        </div>
        <div className="detail-info">
          <div className="engine">
            <div className="engine-head">
              <span>
                <span className={`live-dot ${live ? 'on' : ''}`} /> Stockfish {live ? `· depth ${live.lines[0].depth}` : '· thinking…'}
              </span>
              <span className="muted small">Drag pieces to try your own moves</span>
            </div>
            {engineLines.map((l, i) => (
              <button key={i} className="engine-line" onClick={() => l.pv[0] && onMove(l.pv[0])} title="Play this move">
                <b className="engine-score">{scoreText(l)}</b>
                <span>
                  {l.sans.map((san, k) => {
                    const p = (whiteToMove ? 0 : 1) + k // 0 = White's move at startNumber
                    const moveNumber = startNumber + Math.floor(p / 2)
                    const num = p % 2 === 0 ? `${moveNumber}. ` : k === 0 ? `${moveNumber}... ` : ''
                    return (
                      <span key={k}>
                        {num}
                        {san}{' '}
                      </span>
                    )
                  })}
                </span>
              </button>
            ))}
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
                  Stockfish prefers <span className="lit-move">{group.best.san}</span>
                  {group.avgLoss >= 5 && <>. Your move costs about {formatEval(group.avgLoss)} pawns</>}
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
            <h3>
                Why?
                {target.reply && <span className="muted small"> · from {theirColor === 'white' ? "White's" : "Black's"} side</span>}
                {target.tried && <span className="muted small"> · the move you tried</span>}
              </h3>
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
            {explanation.goodSentence && <p className="better">{explanation.goodSentence}</p>}
            {explanation.compare && <p className="compare">{explanation.compare}</p>}
            {target.reply && target.gameSan === explanation.replySan && (
              <p className="compare">Your opponents usually found this move in your games too.</p>
            )}
              </>
            )}
          </div>

          <details className="about-opening">
            <summary>About this opening</summary>
            <OpeningIdea name={group.opening} games={group.games} compact />
          </details>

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
      </div>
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

