// The Lichess opening explorer: what masters and Lichess players actually play
// from a position, with how often and how well it scores.
// Since 2025 Lichess asks for a personal token for this API. A token is free:
// log in to Lichess, open https://lichess.org/account/oauth/token, create one
// with no permissions ticked, and paste it into the app's settings.
// Without a token the app still works; it just skips this extra detail.

const cache = new Map()

export async function explorerMoves(fen, { db = 'masters', token }) {
  if (!token) return null
  const cacheKey = `${db}|${fen}`
  if (cache.has(cacheKey)) return cache.get(cacheKey)
  const params = new URLSearchParams({ fen, moves: '12', topGames: '0', recentGames: '0' })
  if (db === 'lichess') {
    params.set('speeds', 'blitz,rapid,classical')
    params.set('ratings', '1600,1800,2000,2200,2500')
  }
  const url = `https://explorer.lichess.ovh/${db}?${params}`
  const headers = { Authorization: `Bearer ${token}` }
  let res = await fetch(url, { headers })
  if (res.status === 429) {
    // Too many requests: Lichess asks us to wait a minute before trying again.
    await new Promise((r) => setTimeout(r, 61000))
    res = await fetch(url, { headers })
  }
  if (res.status === 401) throw new Error('Lichess did not accept your token. Check it in Settings.')
  if (!res.ok) throw new Error(`Opening explorer error ${res.status}`)
  const data = await res.json()
  const total = data.white + data.draws + data.black
  const result = {
    total,
    opening: data.opening,
    moves: data.moves.map((m) => {
      const n = m.white + m.draws + m.black
      return {
        san: m.san,
        uci: m.uci,
        games: n,
        share: total ? n / total : 0,
        white: n ? m.white / n : 0,
        draws: n ? m.draws / n : 0,
        black: n ? m.black / n : 0,
      }
    }),
  }
  cache.set(cacheKey, result)
  return result
}
