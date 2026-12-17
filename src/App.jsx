// The main screen. It holds the app's "state" (the data that changes while
// you use it) and passes pieces of it down to smaller components.
import { useMemo, useState } from 'react'
import SettingsForm from './components/SettingsForm.jsx'
import DeviationDetail from './components/DeviationDetail.jsx'
import RepertoireTree from './components/RepertoireTree.jsx'
import LastGameCard from './components/LastGameCard.jsx'
import { severity } from './lib/analyze.js'
import { formatEval } from './components/format.js'
import { fetchGames, parsePgnText } from './lib/fetchGames.js'
import { loadBook } from './lib/openings.js'
import { findDeviation, findDeviationDeep, judgeGame } from './lib/analyze.js'
import { evaluate } from './lib/engine.js'
import { explorerMoves } from './lib/explorer.js'
import { groupDeviations, buildTree, points } from './lib/stats.js'
import { load, save } from './lib/storage.js'
import './App.css'

const DEFAULT_SETTINGS = { site: 'lichess', username: '', max: 50, depth: 14, mode: 'book', token: '', pgn: '' }

export default function App() {
  const [settings, setSettingsState] = useState(() => ({ ...DEFAULT_SETTINGS, ...load('settings', {}) }))
  const [games, setGames] = useState(() => load('games', []))
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const [color, setColor] = useState('all')
  const [family, setFamily] = useState('all')
  const [sortBy, setSortBy] = useState('cost')
  const [selectedKey, setSelectedKey] = useState(null)
  // true when the user asked for just their most recent game
  const [singleGame, setSingleGame] = useState(() => load('singleGame', false))

  const setSettings = (s) => {
    setSettingsState(s)
    save('settings', s)
  }

  // ---------------- Running the analysis ----------------
  // onlyLast = true when the "Analyse my last game" button was pressed.
  async function run(onlyLast = false) {
    setError('')
    setSelectedKey(null)
    try {
      if (settings.mode === 'deep' && !settings.token)
        throw new Error('The masters database needs a Lichess token. Add one in Advanced settings, or switch theory source.')

      setProgress({ text: 'Downloading your games…', done: 0, total: 0 })
      let raw =
        settings.site === 'pgn'
          ? parsePgnText(settings.pgn, settings.username)
          : await fetchGames({
              site: settings.site,
              username: settings.username.trim(),
              // Both sites return newest games first, so asking for 1 game gives the latest one.
              max: onlyLast ? 1 : settings.max,
            })
      if (!raw.length) throw new Error('No standard chess games found.')
      if (onlyLast) raw = settings.site === 'pgn' ? raw.slice(-1) : raw.slice(0, 1) // pasted PGN: the last game in the text
      setSingleGame(onlyLast)
      save('singleGame', onlyLast)
      setColor('all')
      setFamily('all')

      setProgress({ text: 'Loading opening theory…', done: 0, total: raw.length })
      const book = await loadBook()
      const explorer = (fen) => explorerMoves(fen, { db: 'masters', token: settings.token })

      // Results from earlier runs, so we never analyse the same game twice.
      const cache = load('cache', {})
      const out = []
      for (let i = 0; i < raw.length; i++) {
        const g = raw[i]
        const cacheKey = `${g.id}|${settings.mode}|${settings.depth}`
        let result = g.site !== 'PGN' ? cache[cacheKey] : undefined
        if (!result) {
          const found =
            settings.mode === 'deep' ? await findDeviationDeep(g, book, explorer) : findDeviation(g, book)
          const judged = await judgeGame(g, found, evaluate, settings.depth)
          result = { ...found, judged }
          if (g.site !== 'PGN') cache[cacheKey] = result
        }
        out.push({ ...g, ...result })
        setProgress({ text: `Analysing game ${i + 1} of ${raw.length}…`, done: i + 1, total: raw.length })
        if (i % 5 === 4) setGames([...out]) // show results as they arrive
      }
      setGames(out)
      save('games', out)
      save('cache', trimCache(cache))
    } catch (e) {
      setError(e.message || String(e))
    } finally {
      setProgress(null)
    }
  }

  // ---------------- Filtering and statistics ----------------
  const byColor = useMemo(() => games.filter((g) => color === 'all' || g.playerColor === color), [games, color])
  const families = useMemo(() => {
    const counts = {}
    for (const g of byColor) counts[g.family] = (counts[g.family] ?? 0) + 1
    return Object.entries(counts).sort((a, b) => b[1] - a[1])
  }, [byColor])
  const filtered = useMemo(() => byColor.filter((g) => family === 'all' || g.family === family), [byColor, family])

  const groups = useMemo(() => {
    const list = groupDeviations(filtered)
    return list.sort((a, b) =>
      sortBy === 'cost'
        ? b.count * b.avgLoss - a.count * a.avgLoss || b.count - a.count
        : sortBy === 'frequent'
          ? b.count - a.count || b.avgLoss - a.avgLoss
          : b.avgLoss - a.avgLoss,
    )
  }, [filtered, sortBy])

  const tree = useMemo(() => buildTree(filtered), [filtered])
  const selected = groups.find((g) => g.key === selectedKey) ?? groups[0]

  const judged = filtered.filter((g) => g.judged)
  const summary = {
    games: filtered.length,
    score: filtered.length ? Math.round((filtered.reduce((s, g) => s + points(g), 0) / filtered.length) * 100) : 0,
    youLeft: filtered.filter((g) => g.deviation?.leftBy === 'you').length,
    avgLeave: judged.length ? (judged.reduce((s, g) => s + g.judged.moveNumber, 0) / judged.length).toFixed(1) : '–',
    mistakes: judged.filter((g) => g.judged.loss >= 100).length,
  }

  return (
    <div className="app">
      <header>
        <h1>♞ Opening Mistakes Analyzer</h1>
        <p>Find where your games leave opening theory, and what it costs you.</p>
      </header>

      <SettingsForm
        settings={settings}
        onChange={setSettings}
        onRun={() => run(false)}
        onRunLast={() => run(true)}
        running={!!progress}
      />

      {progress && (
        <div className="card progress">
          <div>{progress.text}</div>
          {progress.total > 0 && (
            <div className="bar">
              <span style={{ width: `${(progress.done / progress.total) * 100}%` }} />
            </div>
          )}
        </div>
      )}
      {error && <div className="card error">{error}</div>}

      {games.length > 0 && singleGame && <LastGameCard game={games[0]} />}

      {games.length > 0 && !singleGame && (
        <>
          <div className="card filters">
            <label>
              Colour
              <select value={color} onChange={(e) => (setColor(e.target.value), setFamily('all'))}>
                <option value="all">Both colours</option>
                <option value="white">As White</option>
                <option value="black">As Black</option>
              </select>
            </label>
            <label className="grow">
              Opening
              <select value={family} onChange={(e) => setFamily(e.target.value)}>
                <option value="all">All openings ({byColor.length})</option>
                {families.map(([name, n]) => (
                  <option key={name} value={name}>
                    {name} ({n})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="tiles">
            <Tile label="Games" value={summary.games} />
            <Tile label="Your score" value={`${summary.score}%`} />
            <Tile label="Avg. move you leave theory" value={summary.avgLeave} />
            <Tile label="Games where you left first" value={summary.youLeft} />
            <Tile label="Mistakes right after theory" value={summary.mistakes} />
          </div>
        </>
      )}

      {games.length > 0 && (
        <>
          <div className="columns">
            <div className="card list">
              <div className="list-head">
                <h2>Your deviation points</h2>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="cost">Most costly overall</option>
                  <option value="frequent">Most frequent</option>
                  <option value="worst">Worst single move</option>
                </select>
              </div>
              <p className="muted small">
                Your first move outside theory in each game. Same position + same move are grouped together.
              </p>
              <ol>
                {groups.map((grp) => (
                  <li key={grp.key}>
                    <button
                      className={`dev ${selected?.key === grp.key ? 'active' : ''}`}
                      onClick={() => setSelectedKey(grp.key)}
                    >
                      <span className="dev-move">
                        {grp.moveNumber}
                        {grp.color === 'white' ? '.' : '...'} {grp.played.san}
                      </span>
                      <span className="dev-open">{grp.opening}</span>
                      <span className="dev-meta">
                        {grp.count}× · {grp.avgLoss < 5 ? 'no loss' : `−${formatEval(grp.avgLoss)}`}{' '}
                        <span className={`badge ${severity(grp.avgLoss)}`}>{severity(grp.avgLoss)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            {selected && <DeviationDetail key={selected.key} group={selected} token={settings.token} />}
          </div>

          {!singleGame && <RepertoireTree tree={tree} />}
        </>
      )}

      <footer className="muted small">
        Games from the Lichess and Chess.com public APIs · Theory from lichess-org/chess-openings and the Lichess
        opening explorer · Engine: Stockfish 19 (WASM) · Everything runs in your browser.
      </footer>
    </div>
  )
}

function Tile({ label, value }) {
  return (
    <div className="tile">
      <div className="tile-value">{value}</div>
      <div className="tile-label">{label}</div>
    </div>
  )
}


// Keep the saved cache from growing forever (localStorage holds about 5 MB).
function trimCache(cache) {
  const keys = Object.keys(cache)
  if (keys.length <= 2000) return cache
  return Object.fromEntries(keys.slice(-2000).map((k) => [k, cache[k]]))
}
