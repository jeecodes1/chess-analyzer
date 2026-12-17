// The story-style recap: full-screen cards that play one after another,
// like a year-in-review. Tap the right side for the next card, the left side
// to go back. It describes whichever games your filters currently select.
import { useEffect, useMemo, useState } from 'react'
import { familyOf } from '../lib/analyze.js'
import { groupDeviations, points } from '../lib/stats.js'
import { speedOf } from '../lib/speed.js'
import { formatEval } from './format.js'

const GRADIENTS = [
  'linear-gradient(160deg, #7c3aed, #ff3d7f)',
  'linear-gradient(160deg, #00b894, #b6ff3b)',
  'linear-gradient(160deg, #ff3d7f, #ff9f1c)',
  'linear-gradient(160deg, #1e3a8a, #7de2ff)',
  'linear-gradient(160deg, #ffd23f, #ff5a5a)',
  'linear-gradient(160deg, #3b0764, #c39bff)',
  'linear-gradient(160deg, #0f766e, #7de2ff)',
  'linear-gradient(160deg, #ff3d7f, #7c3aed)',
]
const BLOBS = ['#ffd23f', '#b6ff3b', '#7de2ff', '#ff3d7f', '#ffffff']
const DURATION = 6000

const pct = (x) => `${Math.round(x * 100)}%`
const scoreOf = (list) => list.reduce((s, g) => s + points(g), 0) / list.length

function buildSlides(games, username) {
  const slides = []
  if (!games.length) return slides
  const dates = games.map((g) => (g.date ? new Date(g.date) : null)).filter(Boolean).sort((a, b) => a - b)
  const span = dates.length ? `${dates[0].toLocaleDateString()} – ${dates.at(-1).toLocaleDateString()}` : ''

  // 1. Intro
  slides.push(
    <>
      <div className="kicker">{username ? `${username}, your openings` : 'Your openings'}, reviewed</div>
      <div className="big">{games.length}</div>
      <div className="mid">games played</div>
      <div className="sub">{span}</div>
    </>,
  )

  // 2. Top openings
  const byFamily = {}
  for (const g of games) (byFamily[familyOf(g.opening.name)] ??= []).push(g)
  const families = Object.entries(byFamily).sort((a, b) => b[1].length - a[1].length)
  const [topName, topGames] = families[0]
  slides.push(
    <>
      <div className="kicker">Your number one opening was</div>
      <div className="mid">{topName}</div>
      <div className="sub">
        {topGames.length} games, {pct(topGames.length / games.length)} of everything you played. You scored{' '}
        {pct(scoreOf(topGames))} in it.
      </div>
      <ol>
        {families.slice(0, 5).map(([name, list]) => (
          <li key={name}>
            {name}
            <small>{list.length}</small>
          </li>
        ))}
      </ol>
    </>,
  )

  // 3. White vs Black
  const white = games.filter((g) => g.playerColor === 'white')
  const black = games.filter((g) => g.playerColor === 'black')
  if (white.length && black.length) {
    const better = scoreOf(white) >= scoreOf(black) ? 'White' : 'Black'
    slides.push(
      <>
        <div className="kicker">You're a</div>
        <div className="big">{better}</div>
        <div className="mid">player</div>
        <div className="grid2">
          <div>
            <b>{pct(scoreOf(white))}</b>score as White · {white.length} games
          </div>
          <div>
            <b>{pct(scoreOf(black))}</b>score as Black · {black.length} games
          </div>
        </div>
      </>,
    )
  }

  // 4 & 5. Best and worst openings (at least 5 games)
  const solid = families.filter(([, list]) => list.length >= 5).map(([n, list]) => [n, list, scoreOf(list)])
  if (solid.length >= 2) {
    const best = [...solid].sort((a, b) => b[2] - a[2])[0]
    const worst = [...solid].sort((a, b) => a[2] - b[2])[0]
    slides.push(
      <>
        <div className="kicker">Your superpower</div>
        <div className="mid">{best[0]}</div>
        <div className="big">{pct(best[2])}</div>
        <div className="sub">your score in {best[1].length} games. Keep playing it.</div>
      </>,
    )
    slides.push(
      <>
        <div className="kicker">Your nemesis</div>
        <div className="mid">{worst[0]}</div>
        <div className="big">{pct(worst[2])}</div>
        <div className="sub">your score in {worst[1].length} games. This is the one to study.</div>
      </>,
    )
  }

  // 6. Theory knowledge
  const judged = games.filter((g) => g.judged)
  if (judged.length) {
    const avgMove = judged.reduce((s, g) => s + g.judged.moveNumber, 0) / judged.length
    const youLeft = judged.filter((g) => g.deviation?.leftBy === 'you').length
    slides.push(
      <>
        <div className="kicker">You're on your own from move</div>
        <div className="big">{avgMove.toFixed(1)}</div>
        <div className="sub">
          on average, across {judged.length} games checked by Stockfish. In {youLeft} of them you were the one who left
          the book first.
        </div>
      </>,
    )

    // 7. Costliest habit
    const groups = groupDeviations(judged).filter((g) => g.avgLoss >= 50)
    if (groups.length) {
      const worst = groups.sort((a, b) => b.count * b.avgLoss - a.count * a.avgLoss)[0]
      slides.push(
        <>
          <div className="kicker">Your costliest habit</div>
          <div className="big">
            {worst.moveNumber}
            {worst.color === 'white' ? '.' : '...'}
            {worst.played.san}
          </div>
          <div className="sub">
            in the {worst.opening}. You played it {worst.count}× and it costs about {formatEval(worst.avgLoss)} pawns each
            time. Try <b>{worst.best.san}</b> instead.
          </div>
        </>,
      )
    } else {
      slides.push(
        <>
          <div className="kicker">Your costliest habit</div>
          <div className="mid">Nothing.</div>
          <div className="sub">None of your first moves after theory lost half a pawn or more. Clean openings.</div>
        </>,
      )
    }
  }

  // 8. Biggest win
  const wins = games.filter((g) => g.result === 'win' && g.opponentRating)
  if (wins.length) {
    const scalp = wins.reduce((a, b) => (b.opponentRating > a.opponentRating ? b : a))
    slides.push(
      <>
        <div className="kicker">Your biggest win</div>
        <div className="big">{scalp.opponentRating}</div>
        <div className="sub">
          You beat {scalp.playerColor === 'white' ? scalp.black : scalp.white} in the {familyOf(scalp.opening.name)}
          {scalp.date ? ` on ${new Date(scalp.date).toLocaleDateString()}` : ''}.
        </div>
      </>,
    )
  }

  // 9. Favourite time control
  const bySpeed = {}
  for (const g of games) bySpeed[speedOf(g)] = (bySpeed[speedOf(g)] ?? 0) + 1
  const [speed, n] = Object.entries(bySpeed).sort((a, b) => b[1] - a[1])[0]
  slides.push(
    <>
      <div className="kicker">Your favourite speed</div>
      <div className="big">{speed}</div>
      <div className="sub">
        {n} of your {games.length} games.
      </div>
    </>,
  )

  // 10. Summary
  slides.push(
    <>
      <div className="kicker">That's your review</div>
      <div className="mid">{games.length} games</div>
      <div className="grid2">
        <div>
          <b>{pct(scoreOf(games))}</b>overall score
        </div>
        <div>
          <b>{families.length}</b>different openings
        </div>
        <div>
          <b>{topName.split(' ')[0]}</b>top opening
        </div>
        <div>
          <b>{judged.filter((g) => g.judged.loss >= 100).length}</b>mistakes after theory
        </div>
      </div>
    </>,
  )
  return slides
}

export default function Recap({ games, username, onClose }) {
  const slides = useMemo(() => buildSlides(games, username), [games, username])
  const [i, setI] = useState(0)

  // Move on by itself every few seconds; stop on the last card.
  useEffect(() => {
    if (i >= slides.length - 1) return
    const t = setTimeout(() => setI(i + 1), DURATION)
    return () => clearTimeout(t)
  }, [i, slides.length])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setI((x) => Math.min(x + 1, slides.length - 1))
      if (e.key === 'ArrowLeft') setI((x) => Math.max(x - 1, 0))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [slides.length, onClose])

  if (!slides.length) return null
  const tap = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    if (e.clientX - r.left < r.width / 3) setI(Math.max(i - 1, 0))
    else if (i < slides.length - 1) setI(i + 1)
    else onClose()
  }

  return (
    <div className="story" role="dialog" aria-label="Your openings, reviewed">
      <div className="slide" style={{ background: GRADIENTS[i % GRADIENTS.length] }} onClick={tap}>
        <span className="blob" style={{ width: 260, height: 260, right: -80, top: -60, background: BLOBS[i % 5] }} />
        <span className="blob" style={{ width: 180, height: 180, left: -60, bottom: 60, background: BLOBS[(i + 2) % 5] }} />
        <div className="bars">
          {slides.map((_, k) => (
            <span key={`${k}-${k === i ? i : ''}`} className={k < i ? 'done' : k === i ? 'now' : ''}>
              <i />
            </span>
          ))}
        </div>
        <button
          className="close"
          aria-label="Close"
          onClick={(e) => {
            e.stopPropagation()
            onClose()
          }}
        >
          ×
        </button>
        {slides[i]}
        <div className="foot">
          {i + 1} / {slides.length} · tap to continue
        </div>
      </div>
    </div>
  )
}
