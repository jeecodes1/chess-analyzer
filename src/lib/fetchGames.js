// Downloading games from the two free public APIs.
// Both return a common shape so the rest of the app doesn't care where a game
// came from:
//   { id, url, site, date, white, black, result, playerColor, moves: [SAN...] }
//   result is from the player's point of view: 'win' | 'loss' | 'draw'
import { Chess } from 'chess.js'

export async function fetchGames({ site, username, max }) {
  return site === 'lichess'
    ? fetchLichess(username, max)
    : fetchChessCom(username, max)
}

// ---------- Lichess ----------
// Docs: https://lichess.org/api#tag/Games/operation/apiGamesUser
// We ask for "ndjson": one JSON object per line, one line per game.
async function fetchLichess(username, max) {
  const url =
    `https://lichess.org/api/games/user/${encodeURIComponent(username)}` +
    `?max=${max}&moves=true&opening=false&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence`
  const res = await fetch(url, { headers: { Accept: 'application/x-ndjson' } })
  if (res.status === 404) throw new Error(`Lichess user "${username}" not found.`)
  if (res.status === 429) throw new Error('Lichess says we are asking too fast. Wait a minute and try again.')
  if (!res.ok) throw new Error(`Lichess answered with error ${res.status}.`)
  const text = await res.text()
  const me = username.toLowerCase()
  const games = []
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    const g = JSON.parse(line)
    if (g.variant !== 'standard' || g.initialFen || !g.moves) continue
    const whiteName = g.players.white.user?.name ?? 'Anonymous'
    const blackName = g.players.black.user?.name ?? 'Anonymous'
    const playerColor = whiteName.toLowerCase() === me ? 'white' : 'black'
    const result = !g.winner ? 'draw' : g.winner === playerColor ? 'win' : 'loss'
    games.push({
      id: `li-${g.id}`,
      url: `https://lichess.org/${g.id}${playerColor === 'black' ? '/black' : ''}`,
      site: 'Lichess',
      date: new Date(g.createdAt),
      speed: g.speed,
      white: whiteName,
      black: blackName,
      result,
      playerColor,
      moves: g.moves.split(' '),
    })
  }
  return games
}

// ---------- Chess.com ----------
// Docs: https://www.chess.com/news/view/published-data-api
// Chess.com stores games by month. First we get the list of months
// ("archives"), then we walk backwards from the newest month until we have
// enough games.
async function fetchChessCom(username, max) {
  const user = encodeURIComponent(username.toLowerCase())
  const res = await fetch(`https://api.chess.com/pub/player/${user}/games/archives`)
  if (res.status === 404) throw new Error(`Chess.com user "${username}" not found.`)
  if (!res.ok) throw new Error(`Chess.com answered with error ${res.status}.`)
  const { archives } = await res.json()
  const me = username.toLowerCase()
  const games = []

  for (const monthUrl of [...archives].reverse()) {
    if (games.length >= max) break
    const monthRes = await fetch(monthUrl)
    if (!monthRes.ok) continue
    const { games: monthGames } = await monthRes.json()
    // Newest games first
    for (const g of [...monthGames].reverse()) {
      if (games.length >= max) break
      if (g.rules !== 'chess' || !g.pgn) continue
      if (g.initial_setup && !g.initial_setup.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w')) continue
      const chess = new Chess()
      try {
        chess.loadPgn(g.pgn)
      } catch {
        continue // skip games chess.js can't read
      }
      const playerColor = g.white.username.toLowerCase() === me ? 'white' : 'black'
      const mine = g[playerColor].result
      const result = mine === 'win' ? 'win' : DRAWS.has(mine) ? 'draw' : 'loss'
      games.push({
        id: `cc-${g.uuid ?? g.url}`,
        url: g.url,
        site: 'Chess.com',
        date: new Date(g.end_time * 1000),
        speed: g.time_class,
        white: g.white.username,
        black: g.black.username,
        result,
        playerColor,
        moves: chess.history(),
      })
    }
  }
  return games
}

const DRAWS = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'])

// ---------- Pasted PGN ----------
// Lets you analyse games without any API: paste one or more PGNs.
export function parsePgnText(text, username) {
  const me = username.trim().toLowerCase()
  const chunks = text.split(/\n\s*\n(?=\[Event )/).map((s) => s.trim()).filter(Boolean)
  const games = []
  chunks.forEach((pgn, i) => {
    const chess = new Chess()
    try {
      chess.loadPgn(pgn)
    } catch {
      return
    }
    const h = chess.getHeaders()
    const white = h.White ?? 'White'
    const black = h.Black ?? 'Black'
    const playerColor = black.toLowerCase() === me ? 'black' : 'white'
    const r = h.Result
    const result =
      r === '1/2-1/2' ? 'draw' : (r === '1-0') === (playerColor === 'white') && r !== '*' ? 'win' : 'loss'
    games.push({
      id: `pgn-${i}`,
      url: h.Link ?? h.Site ?? '',
      site: 'PGN',
      date: h.Date ? new Date(h.Date.replaceAll('.', '-')) : null,
      speed: h.TimeControl ?? '',
      white,
      black,
      result,
      playerColor,
      moves: chess.history(),
    })
  })
  return games
}
