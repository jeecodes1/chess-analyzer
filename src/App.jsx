// The main screen. It holds the app's "state" (the data that changes while
// you use it) and passes pieces of it down to smaller components.
//
// The analysis runs in two phases so that 1000+ games stay fast:
//   1. Download + opening detection for ALL games. No engine, takes seconds.
//   2. Stockfish only on the games you are looking at (your chosen opening,
//      variation and rating range). Results are saved, so each game is only
//      ever checked once.
import InstallApp, { AndroidDownload } from './components/InstallApp.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import SettingsForm from './components/SettingsForm.jsx'
import DeviationDetail from './components/DeviationDetail.jsx'
import RepertoireTree from './components/RepertoireTree.jsx'
import LastGameCard from './components/LastGameCard.jsx'
import RatingBands from './components/RatingBands.jsx'
import GameTable from './components/GameTable.jsx'
import { severity, familyOf, variationOf } from './lib/analyze.js'
import { formatEval } from './components/format.js'
import { fetchGames, parsePgnText } from './lib/fetchGames.js'
import { loadBook } from './lib/openings.js'
import { findDeviation, findDeviationDeep, judgeGame } from './lib/analyze.js'
import { evaluate } from './lib/engine.js'
import { explorerMoves } from './lib/explorer.js'
import { groupDeviations, groupKey, buildTree, points } from './lib/stats.js'
import { load, save } from './lib/storage.js'
import { SPEEDS, speedOf } from './lib/speed.js'
import ThemePicker from './components/ThemePicker.jsx'
import Recap from './components/Recap.jsx'
import OpeningIdea from './components/OpeningIdea.jsx'
import TopRepertoires from './components/TopRepertoires.jsx'
import SuccessRates from './components/SuccessRates.jsx'
import FrequentMistakes from './components/FrequentMistakes.jsx'
import Account from './components/Account.jsx'
import PlaySection from './components/PlaySection.jsx'
import HomeBoard from './components/HomeBoard.jsx'
import Drill from './components/Drill.jsx'
import { applyPageTheme } from './lib/themes.js'
import './App.css'

// The 2-player board (same device + online) is archived for now.
// Set this to true to bring it back; all its code is still here.
const SHOW_PLAY = false

const DEFAULT_SETTINGS = { themeVersion: 2, theme: 'recap', board: 'brown', site: 'lichess', username: '', max: 1000, depth: 14, mode: 'book', token: '', pgn: '' }
// Up to this many unchecked games, Stockfish starts by itself. Above it, you press a button.
const AUTO_LIMIT = 100

export default function App() {
  const [settings, setSettingsState] = useState(() => {
    const stored = load('settings', {})
    const saved = { ...DEFAULT_SETTINGS, ...stored }
    // One-time switch to the new "Year in review" look for people who used the old default.
    if (stored.themeVersion !== 2) Object.assign(saved, { theme: 'recap', themeVersion: 2 })
    return saved
  })
  const [showRecap, setShowRecap] = useState(false)
  const [games, setGamesState] = useState(() => load('games', []))
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const [filters, setFiltersState] = useState(() => ({
    speed: 'all',
    color: 'all',
    family: 'all',
    variation: 'all',
    minRating: '',
    maxRating: '',
    ...load('filters', {}),
  }))
  const [sortBy, setSortBy] = useState('cost')
  const [selectedKey, setSelectedKey] = useState(null)
  // true when the user asked for just their most recent game
  const [singleGame, setSingleGame] = useState(() => load('singleGame', false))
  const stopRef = useRef(false)
  const detailRef = useRef(null)
  // Which page is open: 'menu' or a section id. Kept in the address (#games)
  // so the browser's Back button returns to the menu.
  const [view, setView] = useState(() => location.hash.slice(1) || 'menu')
  useEffect(() => {
    const onHash = () => setView(location.hash.slice(1) || 'menu')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const go = (id) => {
    if (id === 'menu') {
      if (location.hash) history.pushState(null, '', location.pathname + location.search)
      setView('menu')
    } else {
      location.hash = id
    }
    window.scrollTo(0, 0)
  }

  // Whenever the theme setting changes, recolour the page.
  useEffect(() => applyPageTheme(settings.theme), [settings.theme])

  const setSettings = (s) => {
    setSettingsState(s)
    save('settings', s)
  }
  const setFilters = (f) => {
    setFiltersState(f)
    save('filters', f)
  }
  const setGames = (list) => {
    setGamesState(list)
    save('games', list)
  }
  // Which settings a game's Stockfish verdict was made with.
  const judgeKey = `${settings.mode}|${settings.depth}`

  // ---------------- Phase 1: download and detect openings ----------------
  // onlyLast = true when the "Analyse my last game" button was pressed.
  async function run(onlyLast = false) {
    setError('')
    setSelectedKey(null)
    stopRef.current = false
    try {
      if (settings.mode === 'deep' && !settings.token)
        throw new Error('The masters database needs a Lichess token. Add one in Advanced settings, or switch theory source.')

      setProgress({ text: 'Downloading your games…' })
      let raw =
        settings.site === 'pgn'
          ? parsePgnText(settings.pgn, settings.username)
          : await fetchGames({
              site: settings.site,
              username: settings.username.trim(),
              // Both sites return newest games first, so asking for 1 game gives the latest one.
              max: onlyLast ? 1 : settings.max,
              token: settings.token,
              onProgress: (n) => setProgress({ text: `Downloading your games… ${n} so far` }),
            })
      if (!raw.length) throw new Error('No standard chess games found.')
      if (onlyLast) raw = settings.site === 'pgn' ? raw.slice(-1) : raw.slice(0, 1) // pasted PGN: the last game in the text

      setProgress({ text: `Finding the opening of ${raw.length} games…` })
      const book = await loadBook()
      const cache = load('cache', {})
      const list = raw.map((g) => {
        const found = findDeviation(g, book)
        const cached = g.site !== 'PGN' ? cache[`${g.id}|${judgeKey}`] : undefined
        return cached ? { ...g, ...found, ...cached, judgedWith: judgeKey } : { ...g, ...found }
      })

      setSingleGame(onlyLast)
      save('singleGame', onlyLast)
      save('lastLoad', Date.now())
      setGames(list)
      // Keep your filters if they still match some of the new games; otherwise start fresh.
      let activeFilters = filters
      if (onlyLast || !applyFilters(list, filters).length) {
        activeFilters = { speed: 'all', color: 'all', family: 'all', variation: 'all', minRating: '', maxRating: '' }
        setFilters(activeFilters)
      }

      // Small selections: check everything right away.
      const todo = onlyLast ? list : applyFilters(list, activeFilters)
      if (onlyLast || todo.filter(needsJudging).length <= AUTO_LIMIT) await judgeGames(todo, list)
    } catch (e) {
      setError(e.message || String(e))
    } finally {
      setProgress(null)
    }
  }

  const needsJudging = (g) => g.judgedWith !== judgeKey

  // ---------------- Coming back: pick up your newest games by itself ----------------
  // If your games were loaded before, quietly download your latest 50 and add
  // the new ones. If nothing is loaded yet but your username is saved, load
  // everything. Runs once when the site opens.
  const [newGames, setNewGames] = useState(0)
  const autoRan = useRef(false)
  useEffect(() => {
    if (autoRan.current) return
    autoRan.current = true
    const name = settings.username.trim()
    if (!name || settings.site === 'pgn') return
    if (!games.length) {
      run(false)
      return
    }
    if (singleGame || Date.now() - load('lastLoad', 0) < 10 * 60 * 1000) return
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function refresh() {
    try {
      setProgress({ text: 'Looking for your newest games…' })
      const latest = await fetchGames({ site: settings.site, username: settings.username.trim(), max: 50, token: settings.token })
      save('lastLoad', Date.now())
      const known = new Set(games.map((g) => g.id))
      const fresh = latest.filter((g) => !known.has(g.id))
      if (!fresh.length) return
      const book = await loadBook()
      const added = fresh.map((g) => ({ ...g, ...findDeviation(g, book) }))
      const list = [...added, ...games].slice(0, Math.max(settings.max, games.length))
      setGames(list)
      setNewGames(added.length)
      const todo = applyFilters(added, filters)
      if (todo.length) await judgeGames(todo, list)
    } catch {
      // No internet or the site is down: keep the games you already have.
    } finally {
      setProgress(null)
    }
  }

  // ---------------- Phase 2: Stockfish on the selected games ----------------
  async function judgeGames(selection, all = games) {
    const todo = selection.filter(needsJudging)
    if (!todo.length) return
    stopRef.current = false
    const book = await loadBook()
    const explorer = (fen) => explorerMoves(fen, { db: 'masters', token: settings.token })
    const cache = load('cache', {})
    const byId = new Map(all.map((g) => [g.id, g]))
    try {
      for (let i = 0; i < todo.length; i++) {
        if (stopRef.current) break
        setProgress({ text: `Stockfish is checking game ${i + 1} of ${todo.length}…`, done: i, total: todo.length, stoppable: true })
        const g = todo[i]
        const found = settings.mode === 'deep' ? await findDeviationDeep(g, book, explorer) : findDeviation(g, book)
        const judged = await judgeGame(g, found, evaluate, settings.depth)
        const result = { deviation: found.deviation, judged }
        if (g.site !== 'PGN') cache[`${g.id}|${judgeKey}`] = result
        byId.set(g.id, { ...g, ...result, judgedWith: judgeKey })
        if (i % 10 === 9) setGamesState([...byId.values()]) // show results as they arrive
      }
    } finally {
      setGames([...byId.values()])
      save('cache', trimCache(cache))
      setProgress(null)
    }
  }

  // ---------------- Filtering and statistics ----------------
  // How many games of each time control (for the menu)
  const speeds = useMemo(() => {
    const counts = countBy(games, speedOf)
    return SPEEDS.concat('Unknown')
      .map((sp) => [sp, counts.find(([k]) => k === sp)?.[1] ?? 0])
      .filter(([, n]) => n > 0)
  }, [games])
  // Games matching the time control and colour: the openings menu counts these.
  const byColor = useMemo(
    () =>
      games.filter(
        (g) =>
          (filters.speed === 'all' || speedOf(g) === filters.speed) &&
          (filters.color === 'all' || g.playerColor === filters.color),
      ),
    [games, filters.speed, filters.color],
  )
  const families = useMemo(() => countBy(byColor, (g) => familyOf(g.opening.name)), [byColor])
  const variations = useMemo(
    () =>
      filters.family === 'all'
        ? []
        : countBy(
            byColor.filter((g) => familyOf(g.opening.name) === filters.family),
            (g) => variationOf(g.opening.name),
          ),
    [byColor, filters.family],
  )
  const filtered = useMemo(() => applyFilters(games, filters), [games, filters])
  const unjudged = filtered.filter(needsJudging).length

  const groups = useMemo(() => {
    const list = groupDeviations(filtered)
    return list.sort((a, b) =>
      sortBy === 'cost'
        ? b.count * b.avgLoss - a.count * a.avgLoss || b.count - a.count
        : sortBy === 'frequent'
          ? b.count - a.count || b.avgLoss - a.avgLoss
          : sortBy === 'rating'
            ? (b.avgOpponent ?? 0) - (a.avgOpponent ?? 0)
            : b.avgLoss - a.avgLoss,
    )
  }, [filtered, sortBy])

  const tree = useMemo(() => buildTree(filtered), [filtered])
  const selected = groups.find((g) => g.key === selectedKey) ?? groups[0]

  const judged = filtered.filter((g) => g.judged)
  const rated = filtered.filter((g) => g.opponentRating)
  const summary = {
    games: filtered.length,
    score: filtered.length ? Math.round((filtered.reduce((s, g) => s + points(g), 0) / filtered.length) * 100) : 0,
    avgOpp: rated.length ? Math.round(rated.reduce((s, g) => s + g.opponentRating, 0) / rated.length) : '–',
    avgLeave: judged.length ? (judged.reduce((s, g) => s + g.judged.moveNumber, 0) / judged.length).toFixed(1) : '–',
    mistakes: judged.filter((g) => g.judged.loss >= 100).length,
  }

  // All games in the chosen time control (for the overview tables).
  const bySpeed = useMemo(
    () => games.filter((g) => !filters.speed || filters.speed === 'all' || speedOf(g) === filters.speed),
    [games, filters.speed],
  )
  // Clicking an opening in an overview table filters the page to it.
  const pickOpening = (color, family) => {
    setFilters({ ...filters, color, family, variation: 'all' })
    setSelectedKey(null)
    if (view !== 'all') go('mistakes')
  }

  const pickGame = (g) => {
    setSelectedKey(groupKey(g.judged.fen, g.judged.played.san))
    go('board')
  }
  const set = (field) => (e) => {
    const value = e.target.value
    const next = { ...filters, [field]: value }
    if (field === 'color' || field === 'speed') {
      // Keep the opening if it still has games with the new setting; otherwise reset it.
      const stillThere = applyFilters(games, { ...next, variation: 'all' }).length > 0
      if (!stillThere) Object.assign(next, { family: 'all', variation: 'all' })
    }
    if (field === 'family') next.variation = 'all'
    setFilters(next)
    setSelectedKey(null)
  }

  // ----- One page per thing you can do; the home page is just the menu. -----
  const filtersBar = games.length > 0 && !singleGame && (
    <>
      <div className="card filters">
        <label>
          Time control
          <select value={filters.speed ?? 'all'} onChange={set('speed')}>
            <option value="all">All time controls ({games.length})</option>
            {speeds.map(([name, n]) => (
              <option key={name} value={name}>
                {name} ({n})
              </option>
            ))}
          </select>
        </label>
        <label>
          Colour
          <select value={filters.color} onChange={set('color')}>
            <option value="all">Both colours</option>
            <option value="white">As White</option>
            <option value="black">As Black</option>
          </select>
        </label>
        <label className="grow">
          Opening
          <select value={filters.family} onChange={set('family')}>
            <option value="all">All openings ({byColor.length})</option>
            {families.map(([name, n]) => (
              <option key={name} value={name}>
                {name} ({n})
              </option>
            ))}
          </select>
        </label>
        <label className="grow">
          Variation
          <select value={filters.variation} onChange={set('variation')} disabled={filters.family === 'all'}>
            <option value="all">{filters.family === 'all' ? 'Pick an opening first' : 'All variations'}</option>
            {variations.map(([name, n]) => (
              <option key={name} value={name}>
                {name} ({n})
              </option>
            ))}
          </select>
        </label>
        <label className="rating">
          Opponent rating from
          <input type="number" value={filters.minRating} onChange={set('minRating')} placeholder="any" step="50" />
        </label>
        <label className="rating">
          to
          <input type="number" value={filters.maxRating} onChange={set('maxRating')} placeholder="any" step="50" />
        </label>
      </div>
      {unjudged > 0 && !progress && (
        <div className="card notice">
          <span>
            <b>{unjudged}</b> of the {filtered.length} games in this selection haven't been checked by Stockfish yet
            (about {Math.max(1, Math.round((unjudged * (settings.mode === 'deep' ? 2.5 : 1)) / 60))} min). Pick an
            opening and variation first to make it quicker.
          </span>
          <button className="primary" onClick={() => judgeGames(filtered)}>
            Check {unjudged} games with Stockfish
          </button>
        </div>
      )}
    </>
  )

  const progressBar = progress && (
    <div className="card progress">
      <div className="progress-head">
        <span>{progress.text}</span>
        {progress.stoppable && (
          <button className="secondary" onClick={() => (stopRef.current = true)}>
            Stop
          </button>
        )}
      </div>
      {progress.total > 0 && (
        <div className="bar">
          <span style={{ width: `${(progress.done / progress.total) * 100}%` }} />
        </div>
      )}
    </div>
  )

  const have = games.length > 0 && !singleGame
  const MENU_GROUPS = [
    { title: 'Start', items: [
      { id: 'all', icon: '🧩', title: 'Everything all at once', desc: 'Every feature on one page, like the original site' },
      { id: 'analyse', icon: '🔍', title: 'Analyse my games', desc: games.length ? `${games.length} games loaded · load again or change player` : 'Download your Lichess or Chess.com games' },
      { id: 'last', icon: '⏱', title: 'Analyse my last game', desc: 'Just your most recent game' },
    ] },
    { title: 'Fix your mistakes', needs: true, items: [
      { id: 'drill', icon: '🎯', title: 'Drill my mistakes', desc: 'A quiz from your own games: find the better move', needs: true },
      { id: 'mistakes', icon: '⚠️', title: 'Most frequent mistakes', desc: 'The bad opening moves you keep repeating', needs: true },
      { id: 'board', icon: '♟', title: 'Study board', desc: 'Replay the moment you left the book and try better moves', needs: true },
    ] },
    { title: 'Your openings', needs: true, items: [
      { id: 'repertoire', icon: '📚', title: 'Top repertoires', desc: 'Your main openings, and masters who play them', needs: true },
      { id: 'rates', icon: '📊', title: 'Success and failure rates', desc: 'Your best and worst openings with each colour', needs: true },
      { id: 'tree', icon: '🌳', title: 'Repertoire tree', desc: 'The moves you actually play', needs: true },
      { id: 'recap', icon: '🎬', title: 'Your openings, reviewed', desc: 'Your openings as a story', needs: true },
    ] },
    { title: 'Stats', needs: true, items: [
      { id: 'summary', icon: '🔢', title: 'Summary', desc: 'Your score, your opponents, and when you leave the book', needs: true },
      { id: 'bands', icon: '📈', title: 'Results by opponent rating', desc: 'Against weaker and stronger players', needs: true },
      { id: 'games', icon: '🗂', title: 'All games', desc: 'Every game, sortable', needs: true },
    ] },
    { title: 'Settings', items: [
      { id: 'settings', icon: '🎨', title: 'Look and app', desc: 'Themes, board colours, install the app' },
      ...(SHOW_PLAY ? [{ id: 'play', icon: '🤝', title: 'Play a 2-player game', desc: 'On one device or online' }] : []),
    ] },
  ]
  // 'bot' is not in the list: on phones a big button opens it instead of the side board.
  const MENU = [...MENU_GROUPS.flatMap((g) => g.items), { id: 'bot', icon: '🤪', title: 'Play Blunder Master' }]
  const current = MENU.find((m) => m.id === view)
  const openItem = (m) => {
    if (m.id === 'recap' && have) return setShowRecap(true)
    if (m.id === 'last') {
      go('last')
      return
    }
    go(m.id)
  }
  const studyMistake = (key) => {
    setSelectedKey(key)
    go('board')
  }

  const deviationList = (
    <div className="card list">
      <div className="list-head">
        <h2>Where you left the book</h2>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="cost">Most costly overall</option>
          <option value="frequent">Most frequent</option>
          <option value="worst">Worst single move</option>
          <option value="rating">Strongest opponents</option>
        </select>
      </div>
      <p className="muted small">In each game, your first move that isn't one of the well-known opening moves ("the book"). The same move in the same position is counted together.</p>
      <ol>
        {groups.map((grp) => (
          <li key={grp.key}>
            <button
              className={`dev ${selected?.key === grp.key ? 'active' : ''}`}
              onClick={() => {
                setSelectedKey(grp.key)
                detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
            >
              <span className="dev-move">
                {grp.moveNumber}
                {grp.color === 'white' ? '.' : '...'} {grp.played.san}
              </span>
              <span className="dev-open">{grp.opening}</span>
              <span className="dev-meta">
                {grp.count}× · {grp.avgLoss < 5 ? 'no loss' : `−${formatEval(grp.avgLoss)}`}
                {grp.avgOpponent ? ` · opp. avg ${grp.avgOpponent}` : ''}{' '}
                <span className={`badge ${severity(grp.avgLoss)}`}>{severity(grp.avgLoss)}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
  const everything = (
    <>
      <div className="card settings-page all-look">
        <ThemePicker settings={settings} onChange={setSettings} />
      </div>
      <SettingsForm
        settings={settings}
        onChange={setSettings}
        onRun={() => run(false)}
        onRunLast={() => run(true)}
        running={!!progress}
      />
      {progressBar}
      {error && <div className="card error">{error}</div>}
      {games.length > 0 && singleGame && <LastGameCard game={games[0]} />}
      {have && (
        <>
          {filtersBar}
          {filtered.length > 0 && (
            <div className="card recap-cta">
              <div>
                <b>Your openings, reviewed</b>
                {filtered.length} games, told as a story.
              </div>
              <button onClick={() => setShowRecap(true)}>▶ Play your recap</button>
            </div>
          )}
          <TopRepertoires games={bySpeed} onPick={pickOpening} token={settings.token} />
          <SuccessRates games={bySpeed} onPick={pickOpening} />
          {filters.family !== 'all' && filtered.length > 0 && (
            <OpeningIdea
              name={filters.variation === 'all' ? filters.family : `${filters.family}: ${filters.variation}`}
              games={filtered}
            />
          )}
          <div className="tiles">
            <Tile label="Games" value={summary.games} />
            <Tile label="Your score" value={`${summary.score}%`} />
            <Tile label="Avg. opponent rating" value={summary.avgOpp} />
            <Tile label="Move you usually leave the book" value={summary.avgLeave} />
            <Tile label="Costly moves right after the book" value={summary.mistakes} />
          </div>
          <FrequentMistakes
            groups={groups}
            boardTheme={settings.board}
            onPick={(key) => {
              setSelectedKey(key)
              detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
          />
          <Fold title="🎯 Drill my mistakes" lazy>
            <Drill groups={groups} boardTheme={settings.board} depth={settings.depth} />
          </Fold>
        </>
      )}
      {games.length > 0 && (
        <div className="all-stack" ref={detailRef}>
          {selected && <DeviationDetail key={selected.key} group={selected} token={settings.token} boardTheme={settings.board} depth={settings.depth} allGames={games} />}
          {deviationList}
        </div>
      )}
      {have && (
        <>
          <RatingBands games={filtered} />
          <GameTable games={filtered} onPick={(g) => {
            setSelectedKey(groupKey(g.judged.fen, g.judged.played.san))
            detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }} />
          <RepertoireTree tree={tree} orientation={filters.color === 'black' ? 'black' : 'white'} boardTheme={settings.board} />
        </>
      )}
    </>
  )

  let page = null
  if (view === 'all') page = everything
  else if (current?.needs && !have)
    page = (
      <>
        <div className="card notice">
          <span>
            {singleGame
              ? 'Right now only your last game is loaded. Load your games below to see this.'
              : 'First load your games. This page fills in as soon as they are ready.'}
          </span>
        </div>
        <SettingsForm
          settings={settings}
          onChange={setSettings}
          onRun={() => run(false)}
          onRunLast={() => {
            run(true)
            go('last')
          }}
          running={!!progress}
        />
        {progressBar}
        {error && <div className="card error">{error}</div>}
      </>
    )
  else if (view === 'recap')
    page = (
      <div className="card">
        <button className="primary" onClick={() => setShowRecap(true)}>
          ▶ Play your recap
        </button>
      </div>
    )
  else if (view === 'analyse')
    page = (
      <>
        <SettingsForm
          settings={settings}
          onChange={setSettings}
          onRun={() => run(false)}
          onRunLast={() => {
            run(true)
            go('last')
          }}
          running={!!progress}
        />
        {progressBar}
        {error && <div className="card error">{error}</div>}
        {have && (
          <>
            <h3 className="results-title">✓ Results for {games.length} games</h3>
            {filtersBar}
            <div className="tiles">
              <Tile label="Games" value={summary.games} />
              <Tile label="Your score" value={`${summary.score}%`} />
              <Tile label="Avg. opponent rating" value={summary.avgOpp} />
              <Tile label="Move you usually leave the book" value={summary.avgLeave} />
              <Tile label="Costly moves right after the book" value={summary.mistakes} />
            </div>
            <FrequentMistakes
              groups={groups}
              boardTheme={settings.board}
              onPick={(key) => {
                setSelectedKey(key)
                detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
            />
            <div ref={detailRef}>
              {selected && (
                <DeviationDetail key={selected.key} group={selected} token={settings.token} boardTheme={settings.board} depth={settings.depth} allGames={games} />
              )}
            </div>
            <div className="more-links">
              <span className="muted small">More:</span>
              {['repertoire', 'rates', 'tree', 'bands', 'games'].map((id) => {
                const m = MENU.find((x) => x.id === id)
                return (
                  <button key={id} className="chip" onClick={() => go(id)}>
                    {m.icon} {m.title}
                  </button>
                )
              })}
              <button className="chip" onClick={() => setShowRecap(true)}>
                🎬 Recap
              </button>
            </div>
          </>
        )}
      </>
    )
  else if (view === 'last')
    page = (
      <>
        {!singleGame && !progress && (
          <div className="card">
            <p>Enter your username under Analyse my games first, then:</p>
            <button className="primary" onClick={() => run(true)} disabled={!settings.username}>
              Analyse my last game
            </button>
          </div>
        )}
        {progressBar}
        {error && <div className="card error">{error}</div>}
        {games.length > 0 && singleGame && <LastGameCard game={games[0]} />}
        {games.length > 0 && singleGame && selected && (
          <DeviationDetail key={selected.key} group={selected} token={settings.token} boardTheme={settings.board} depth={settings.depth} allGames={games} />
        )}
      </>
    )
  else if (view === 'repertoire') page = <TopRepertoires games={bySpeed} onPick={pickOpening} token={settings.token} />
  else if (view === 'rates') page = <SuccessRates games={bySpeed} onPick={pickOpening} />
  else if (view === 'mistakes')
    page = (
      <>
        {filtersBar}
        <FrequentMistakes groups={groups} boardTheme={settings.board} onPick={studyMistake} />
      </>
    )
  else if (view === 'board')
    page = (
      <>
        {filtersBar}
        {filters.family !== 'all' && filtered.length > 0 && (
          <Fold title={`About the ${filters.variation === 'all' ? filters.family : filters.variation}`}>
            <OpeningIdea
              name={filters.variation === 'all' ? filters.family : `${filters.family}: ${filters.variation}`}
              games={filtered}
            />
          </Fold>
        )}
        <div ref={detailRef}>
          {selected ? (
            <DeviationDetail key={selected.key} group={selected} token={settings.token} boardTheme={settings.board} depth={settings.depth} allGames={games} />
          ) : (
            <div className="card muted">No games checked by Stockfish in this selection yet.</div>
          )}
        </div>
        <Fold title={`Every move where you left the book (${groups.length})`}>
          <div className="card list">
            <div className="list-head">
              <h2>Where you left the book</h2>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="cost">Most costly overall</option>
                <option value="frequent">Most frequent</option>
                <option value="worst">Worst single move</option>
                <option value="rating">Strongest opponents</option>
              </select>
            </div>
            <p className="muted small">In each game, your first move that isn't one of the well-known opening moves ("the book"). The same move in the same position is counted together.</p>
            <ol>
              {groups.map((grp) => (
                <li key={grp.key}>
                  <button
                    className={`dev ${selected?.key === grp.key ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedKey(grp.key)
                      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }}
                  >
                    <span className="dev-move">
                      {grp.moveNumber}
                      {grp.color === 'white' ? '.' : '...'} {grp.played.san}
                    </span>
                    <span className="dev-open">{grp.opening}</span>
                    <span className="dev-meta">
                      {grp.count}× · {grp.avgLoss < 5 ? 'no loss' : `−${formatEval(grp.avgLoss)}`}
                      {grp.avgOpponent ? ` · opp. avg ${grp.avgOpponent}` : ''}{' '}
                      <span className={`badge ${severity(grp.avgLoss)}`}>{severity(grp.avgLoss)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </Fold>
      </>
    )
  else if (view === 'drill')
    page = (
      <>
        {filtersBar}
        <Drill groups={groups} boardTheme={settings.board} depth={settings.depth} />
      </>
    )
  else if (view === 'summary')
    page = (
      <>
        {filtersBar}
        <div className="tiles">
          <Tile label="Games" value={summary.games} />
          <Tile label="Your score" value={`${summary.score}%`} />
          <Tile label="Avg. opponent rating" value={summary.avgOpp} />
          <Tile label="Move you usually leave the book" value={summary.avgLeave} />
          <Tile label="Costly moves right after the book" value={summary.mistakes} />
        </div>
      </>
    )
  else if (view === 'bands')
    page = (
      <>
        {filtersBar}
        <RatingBands games={filtered} />
      </>
    )
  else if (view === 'games')
    page = (
      <>
        {filtersBar}
        <GameTable games={filtered} onPick={pickGame} />
      </>
    )
  else if (view === 'tree')
    page = (
      <>
        {filtersBar}
        <RepertoireTree tree={tree} orientation={filters.color === 'black' ? 'black' : 'white'} boardTheme={settings.board} />
      </>
    )
  else if (view === 'settings')
    page = (
      <div className="card settings-page">
        <ThemePicker settings={settings} onChange={setSettings} />
        <div className="app-buttons">
          <InstallApp />
          <AndroidDownload />
        </div>
      </div>
    )
  else if (view === 'bot') page = <HomeBoard />
  else if (view === 'play' && SHOW_PLAY) page = <PlaySection boardTheme={settings.board} />

  return (
    <div className="app">
      <header className="top-bar">
        <button className="brand" onClick={() => go('menu')} title="Menu">
          <img src="./favicon.svg" alt="" className="logo" /> <span>Blunder Away</span>
        </button>
        <Account />
      </header>

      {view === 'menu' || !current ? (
        <div className="home-layout">
        <nav className="menu">
          {progress && progressBar}
          {newGames > 0 && !progress && (
            <div className="card notice new-games">
              <span>
                ✓ Added your {newGames} newest game{newGames > 1 ? 's' : ''} since last time.
              </span>
            </div>
          )}
          <button className="primary phone-only bot-button" onClick={() => go('bot')}>
            🤪 Play Blunder Master <span className="small">(rating −∞)</span>
          </button>
          <p className="muted small menu-hint">
            "The book" (also called theory) means the well-known opening moves that strong players use. Blunder Away
            finds the first move where you left it, and whether that cost you.
          </p>
          {MENU_GROUPS.map((g) => (
            <section key={g.title} className="menu-group">
              <h3>{g.title}</h3>
              <ul>
                {g.items.map((m) => (
                  <li key={m.id}>
                    <button className="menu-item" onClick={() => openItem(m)}>
                      <span className="menu-icon">{m.icon}</span>
                      <span className="menu-text">
                        <b>{m.title}</b>
                        <span className="muted small">{m.desc}</span>
                      </span>
                      <span className="menu-arrow">›</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
        <div className="desktop-only home-side">
          <HomeBoard />
        </div>
        </div>
      ) : (
        <main className={`section-page ${['repertoire', 'rates', 'mistakes', 'bands', 'games', 'tree'].includes(view) ? 'hide-title' : ''}`}>
          <div className="section-head">
            <button className="chip back" onClick={() => go('menu')}>
              ← Menu
            </button>
            <h2>
              {current.icon} {current.title}
            </h2>
          </div>
          {page}
        </main>
      )}
      {showRecap && <Recap games={filtered} username={settings.username} onClose={() => setShowRecap(false)} />}

      <footer className="muted small">
        Games from the Lichess and Chess.com public APIs · Theory from lichess-org/chess-openings and the Lichess
        opening explorer · Engine: Stockfish 19 (WASM) · Everything runs in your browser.
      </footer>
    </div>
  )
}

// A section that stays closed until you click its title.
// lazy: only build the contents once it is opened (a board needs to be
// visible when it is first drawn, so it knows its size).
function Fold({ title, children, lazy = false, defaultOpen = false, id }) {
  const [open, setOpen] = useState(defaultOpen)
  const ref = useRef(null)
  useEffect(() => {
    if (defaultOpen) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [defaultOpen])
  return (
    <details ref={ref} id={id} className="card fold" open={defaultOpen || undefined} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{title}</summary>
      <div className="fold-body">{!lazy || open ? children : null}</div>
    </details>
  )
}

function applyFilters(list, f) {
  const min = Number(f.minRating) || 0
  const max = Number(f.maxRating) || Infinity
  return list.filter(
    (g) =>
      (!f.speed || f.speed === 'all' || speedOf(g) === f.speed) &&
      (f.color === 'all' || g.playerColor === f.color) &&
      (f.family === 'all' || familyOf(g.opening.name) === f.family) &&
      (f.variation === 'all' || variationOf(g.opening.name) === f.variation) &&
      (!min && max === Infinity ? true : g.opponentRating >= min && g.opponentRating <= max),
  )
}

// [["Sicilian Defense", 120], ["French Defense", 80], ...] sorted by count
function countBy(list, keyOf) {
  const counts = {}
  for (const g of list) counts[keyOf(g)] = (counts[keyOf(g)] ?? 0) + 1
  return Object.entries(counts).sort((a, b) => b[1] - a[1])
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
  if (keys.length <= 3000) return cache
  return Object.fromEntries(keys.slice(-3000).map((k) => [k, cache[k]]))
}
