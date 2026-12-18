// Which masters play an opening.
//
// 1. FAMOUS_PLAYERS: a short hand-written list of world-class players known
//    for each opening. Always available, no internet needed.
// 2. mastersForLine(): with a free Lichess token, asks the Lichess masters
//    database (2,000,000+ over-the-board games, players rated 2200+) for the
//    highest-rated games in the opening position and the main moves after it,
//    then counts how many of those games each player played with your colour.
import { Chess } from 'chess.js'

export const FAMOUS_PLAYERS = {
  'Sicilian Defense': ['Garry Kasparov', 'Bobby Fischer', 'Maxime Vachier-Lagrave', 'Magnus Carlsen'],
  'French Defense': ['Mikhail Botvinnik', 'Viktor Korchnoi', 'Wolfgang Uhlmann', 'Alexander Morozevich'],
  'Caro-Kann Defense': ['Anatoly Karpov', 'Viswanathan Anand', 'Tigran Petrosian', 'Ding Liren'],
  'Ruy Lopez': ['Bobby Fischer', 'Garry Kasparov', 'Magnus Carlsen', 'Vladimir Kramnik'],
  'Italian Game': ['Magnus Carlsen', 'Fabiano Caruana', 'Wesley So'],
  "Queen's Gambit Declined": ['José Raúl Capablanca', 'Anatoly Karpov', 'Magnus Carlsen'],
  'Slav Defense': ['Vasily Smyslov', 'Vladimir Kramnik', 'Viswanathan Anand'],
  'Semi-Slav Defense': ['Vladimir Kramnik', 'Viswanathan Anand', 'Alexei Shirov'],
  'Nimzo-Indian Defense': ['Aron Nimzowitsch', 'Anatoly Karpov', 'Garry Kasparov', 'Boris Spassky'],
  "King's Indian Defense": ['Garry Kasparov', 'Bobby Fischer', 'Teimour Radjabov', 'Hikaru Nakamura'],
  'Grünfeld Defense': ['Garry Kasparov', 'Peter Svidler', 'Maxime Vachier-Lagrave'],
  'English Opening': ['Mikhail Botvinnik', 'Anatoly Karpov', 'Vladimir Kramnik'],
  'Scandinavian Defense': ['Sergei Tiviakov', 'Bent Larsen'],
  'Alekhine Defense': ['Alexander Alekhine', 'Bent Larsen', 'Bobby Fischer'],
  'Scotch Game': ['Garry Kasparov'],
  'Dutch Defense': ['Mikhail Botvinnik', 'Hikaru Nakamura', 'Simen Agdestein'],
  'Benoni Defense': ['Mikhail Tal', 'Bobby Fischer'],
  'Benko Gambit': ['Pal Benko'],
  'Catalan Opening': ['Vladimir Kramnik', 'Magnus Carlsen'],
  'Réti Opening': ['Richard Réti', 'Vladimir Kramnik'],
  'Nimzo-Larsen Attack': ['Bent Larsen'],
  'Bird Opening': ['Henry Bird', 'Bent Larsen'],
  'Trompowsky Attack': ['Julian Hodgson'],
  'Rapport-Jobava System': ['Richárd Rapport', 'Baadur Jobava'],
  'Tarrasch Defense': ['Siegbert Tarrasch', 'Garry Kasparov'],
  'London System': ['Magnus Carlsen', 'Gata Kamsky'],
  "King's Gambit": ['Adolf Anderssen', 'Boris Spassky'],
  'Philidor Defense': ['François-André Philidor'],
}

// Opening name -> moves of its line, from public/openings.tsv.
let linesPromise = null
function loadLines() {
  linesPromise ??= fetch(`${import.meta.env?.BASE_URL ?? '/'}openings.tsv`)
    .then((r) => r.text())
    .then((text) => {
      const map = new Map()
      for (const row of text.trim().split('\n').slice(1)) {
        const [, name, pgn] = row.split('\t')
        const sans = pgn.split(/\s+/).filter((t) => !/^\d+\.$/.test(t))
        if (!map.has(name) || map.get(name).length > sans.length) map.set(name, sans)
      }
      return map
    })
  return linesPromise
}

// "Carlsen, Magnus" -> "Magnus Carlsen"
const niceName = (n) => (n.includes(', ') ? n.split(', ').reverse().join(' ') : n)

async function topGames(fen, token) {
  const key = `masters-top|${fen}`
  const cached = sessionStorage.getItem(key)
  if (cached) return JSON.parse(cached)
  const params = new URLSearchParams({ fen, moves: '4', topGames: '15', recentGames: '0' })
  const headers = { Authorization: `Bearer ${token}` }
  let res = await fetch(`https://explorer.lichess.ovh/masters?${params}`, { headers })
  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 61000))
    res = await fetch(`https://explorer.lichess.ovh/masters?${params}`, { headers })
  }
  if (res.status === 401) throw new Error('Lichess did not accept your token.')
  if (!res.ok) throw new Error(`Masters database error ${res.status}`)
  const data = await res.json()
  const out = {
    total: data.white + data.draws + data.black,
    moves: data.moves.map((m) => m.uci),
    games: data.topGames.map((g) => ({ id: g.id, white: g.white, black: g.black, year: g.year })),
  }
  sessionStorage.setItem(key, JSON.stringify(out))
  return out
}

// names: opening names to try, most specific first. color: 'white' | 'black'.
export async function mastersForLine(names, color, token) {
  const lines = await loadLines()
  const name = names.find((n) => lines.has(n))
  if (!name) return null
  const chess = new Chess()
  for (const san of lines.get(name)) chess.move(san)
  const root = await topGames(chess.fen(), token)
  // Also look one move deeper, so more than 15 games are counted.
  const seen = new Map(root.games.map((g) => [g.id, g]))
  for (const uci of root.moves.slice(0, 4)) {
    const c = new Chess(chess.fen())
    try {
      c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
    } catch {
      continue
    }
    const next = await topGames(c.fen(), token)
    for (const g of next.games) seen.set(g.id, g)
  }
  const counts = new Map()
  for (const g of seen.values()) {
    const p = g[color]
    const n = niceName(p.name)
    const e = counts.get(n) ?? { name: n, games: 0, best: 0 }
    e.games++
    e.best = Math.max(e.best, p.rating ?? 0)
    counts.set(n, e)
  }
  return {
    name,
    total: root.total,
    sample: seen.size,
    players: [...counts.values()].sort((a, b) => b.games - a.games || b.best - a.best).slice(0, 5),
  }
}
