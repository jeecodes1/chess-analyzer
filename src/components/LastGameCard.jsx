// Shown when you analyse just your last game: who you played, the result,
// the opening, and a one-sentence verdict on how you came out of the opening.
import { formatEval } from './format.js'

export default function LastGameCard({ game }) {
  const j = game.judged
  const d = game.deviation
  const opponent = game.playerColor === 'white' ? game.black : game.white

  let verdict
  if (!d || !j) {
    verdict = 'This game never left the well-known opening moves (or ended before you had to play a move of your own).'
  } else {
    const who =
      d.leftBy === 'you'
        ? 'You left the book'
        : d.leftBy === 'opponent'
          ? 'Your opponent left the book first'
          : 'The book ran out'
    const moveText = `${j.moveNumber}${game.playerColor === 'white' ? '.' : '...'} ${j.played.san}`
    if (j.best.uci === j.played.uci || j.loss < 5) {
      verdict = `${who} at move ${Math.floor(d.ply / 2) + 1}. Your first move on your own, ${moveText}, was Stockfish's top choice.`
    } else {
      verdict = `${who} at move ${Math.floor(d.ply / 2) + 1}. Your first move on your own was ${moveText}, which is ${
        j.severity === 'good' ? 'fine' : `${j.severity === 'inaccuracy' ? 'an' : 'a'} ${j.severity}`
      } (costs ${formatEval(j.loss)} pawns). Stockfish preferred ${j.best.san}.`
    }
  }

  return (
    <div className="card last-game">
      <div className="muted small">
        Your last game · {game.site}
        {game.date ? ` · ${new Date(game.date).toLocaleString()}` : ''}
        {game.speed ? ` · ${game.speed}` : ''}
      </div>
      <div className="players">
        You ({game.playerColor}) vs {opponent} · <span className={`result ${game.result}`}>{game.result}</span>
      </div>
      <div>
        {game.opening.eco} {game.opening.name}
        {game.url && game.url.startsWith('http') && (
          <>
            {' · '}
            <a href={game.url} target="_blank" rel="noreferrer">
              open the game
            </a>
          </>
        )}
      </div>
      <p className="verdict">{verdict}</p>
    </div>
  )
}
