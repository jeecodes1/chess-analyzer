// Success and failure rates: for each colour, your overall win/draw/loss
// split, then the openings where you score best and worst.
// An opening needs at least MIN_GAMES games to be ranked, so one lucky win
// doesn't put it at the top.
import { familyOf } from '../lib/analyze.js'
import { points } from '../lib/stats.js'

const MIN_GAMES = 5
const SHOW = 3

function rates(list) {
  const n = list.length
  const pct = (k) => (n ? Math.round((list.filter((g) => g.result === k).length / n) * 100) : 0)
  return {
    games: n,
    win: pct('win'),
    draw: pct('draw'),
    loss: pct('loss'),
    score: n ? Math.round((list.reduce((s, g) => s + points(g), 0) / n) * 100) : 0,
  }
}

function WdlBar({ r }) {
  return (
    <div className="wdl" title={`${r.win}% wins, ${r.draw}% draws, ${r.loss}% losses`}>
      <span className="w" style={{ width: `${r.win}%` }} />
      <span className="d" style={{ width: `${r.draw}%` }} />
      <span className="l" style={{ width: `${r.loss}%` }} />
    </div>
  )
}

function Row({ family, r, onPick }) {
  return (
    <li>
      <button className="rate-row" onClick={onPick}>
        <span className="rate-name">
          <b>{family}</b>
          <span className="muted small"> {r.games} games</span>
        </span>
        <WdlBar r={r} />
        <span className="rate-nums small">
          <span className="good">{r.win}% W</span> · {r.draw}% D · <span className="bad">{r.loss}% L</span>
        </span>
      </button>
    </li>
  )
}

function ColourColumn({ games, color, onPick }) {
  const mine = games.filter((g) => g.playerColor === color)
  if (!mine.length) return null
  const overall = rates(mine)
  const byFamily = {}
  for (const g of mine) (byFamily[familyOf(g.opening.name)] ??= []).push(g)
  const ranked = Object.entries(byFamily)
    .filter(([, list]) => list.length >= MIN_GAMES)
    .map(([family, list]) => ({ family, r: rates(list) }))
    .sort((a, b) => b.r.score - a.r.score || b.r.games - a.r.games)
  const best = ranked.slice(0, SHOW)
  const worst = ranked.slice(-SHOW).reverse().filter((x) => !best.includes(x))

  return (
    <div className="rate-col">
      <h3>
        <span className={`side ${color}`}>{color === 'white' ? 'White' : 'Black'}</span> {overall.games} games
      </h3>
      <WdlBar r={overall} />
      <div className="rate-overall small">
        <span className="good">{overall.win}% wins</span> · {overall.draw}% draws ·{' '}
        <span className="bad">{overall.loss}% losses</span> · score {overall.score}%
      </div>
      {ranked.length ? (
        <>
          <h4>Highest success</h4>
          <ul className="rate-list">
            {best.map((x) => (
              <Row key={x.family} {...x} onPick={() => onPick(color, x.family)} />
            ))}
          </ul>
          {worst.length > 0 && (
            <>
              <h4>Lowest success</h4>
              <ul className="rate-list">
                {worst.map((x) => (
                  <Row key={x.family} {...x} onPick={() => onPick(color, x.family)} />
                ))}
              </ul>
            </>
          )}
        </>
      ) : (
        <p className="muted small">No opening has {MIN_GAMES}+ games with this colour yet.</p>
      )}
    </div>
  )
}

export default function SuccessRates({ games, onPick }) {
  if (!games.length) return null
  return (
    <div className="card rates">
      <h2>Success and failure rates</h2>
      <p className="muted small">
        Openings ranked by your score (wins + half the draws). Only openings with {MIN_GAMES}+ games are ranked. Click one
        to focus on it.
      </p>
      <div className="rate-cols">
        <ColourColumn games={games} color="white" onPick={onPick} />
        <ColourColumn games={games} color="black" onPick={onPick} />
      </div>
    </div>
  )
}
