// Where did you (and your opponents) castle in these games?
// We replay each game and look for the first O-O (kingside) or O-O-O (queenside).
export function castlingStats(games) {
  const empty = () => ({ kingside: 0, queenside: 0, none: 0 })
  const stats = { you: empty(), opponent: empty(), games: games.length }
  for (const g of games) {
    const found = { white: 'none', black: 'none' }
    g.moves.forEach((san, i) => {
      const side = i % 2 === 0 ? 'white' : 'black'
      if (found[side] !== 'none') return
      if (san.startsWith('O-O-O')) found[side] = 'queenside'
      else if (san.startsWith('O-O')) found[side] = 'kingside'
    })
    const opp = g.playerColor === 'white' ? 'black' : 'white'
    stats.you[found[g.playerColor]]++
    stats.opponent[found[opp]]++
  }
  return stats
}
