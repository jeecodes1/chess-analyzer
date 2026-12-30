// The first thing you see once your games are loaded: the one opening habit
// that costs you the most, and what to do about it. Then your other habits.
import MiniBoard from './MiniBoard.jsx'
import BookLine, { markFor } from './BookLine.jsx'
import { formatEval } from './format.js'
import { severity } from '../lib/analyze.js'

const MIN_LOSS = 50 // half a pawn, the same limit the other pages use
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)

export default function HomeOverview({ groups, boardTheme, summary, unchecked, onDrill, onStudy, onCheck }) {
  const costly = groups
    .filter((g) => g.avgLoss >= MIN_LOSS && g.best?.uci && g.best.uci !== g.played.uci)
    .sort((a, b) => b.count * b.avgLoss - a.count * a.avgLoss)
  const [top, ...rest] = costly

  return (
    <>
      {top ? (
        <section className="habit">
          <div className="habit-board">
            <MiniBoard
              moves={top.line}
              orientation={top.color}
              theme={boardTheme}
              wrong={top.played.uci.slice(2, 4)}
              lit={top.best.uci.slice(2, 4)}
            />
          </div>
          <div className="habit-text">
            <h1>
              {top.played.san} is costing you. Play <span className="lit-move">{top.best.san}</span> instead.
            </h1>
            <BookLine line={top.line} played={top.played.san} loss={top.avgLoss} />
            <p>
              You played it {times(top.count)} in the <span className="opening-name">{top.opening}</span>, and it gave
              away about {formatEval(top.avgLoss)} pawns{top.count > 1 ? ' each time' : ''}.
            </p>
            <div className="habit-actions">
              <button className="primary" onClick={onDrill}>
                Drill my mistakes
              </button>
              <button className="secondary" onClick={() => onStudy(top.key)}>
                Study this position
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="habit no-board">
          <div className="habit-text">
            <h1>{unchecked ? 'Your games are loaded. Now find the mistakes.' : 'No costly opening habits in these games.'}</h1>
            <p>
              {unchecked
                ? `Stockfish still has ${unchecked} games to check. It looks at the first move you made on your own in each one.`
                : 'None of your first moves after the book lost half a pawn or more. Load more games to dig deeper.'}
            </p>
            {unchecked > 0 && (
              <div className="habit-actions">
                <button className="primary" onClick={onCheck}>
                  Choose games to check
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {summary}

      {rest.length > 0 && (
        <section className="next-habits">
          <h2>Next to fix</h2>
          <ul>
            {rest.slice(0, 4).map((g) => (
              <li key={g.key}>
                <button onClick={() => onStudy(g.key)}>
                  <MiniBoard moves={g.line} orientation={g.color} theme={boardTheme} size={56} wrong={g.played.uci.slice(2, 4)} lit={g.best.uci.slice(2, 4)} />
                  <span className="next-main">
                    <b>
                      {g.moveNumber}
                      {g.color === 'white' ? '.' : '…'} {g.played.san}
                      <span className={`mark ${severity(g.avgLoss)}`}>{markFor(g.avgLoss)}</span>
                    </b>
                    <span className="opening-name">{g.opening}</span>
                  </span>
                  <span className="next-better">
                    Better <span className="lit-move">{g.best.san}</span>
                  </span>
                  <span className="next-cost">
                    −{formatEval(g.avgLoss)}
                    <small>{g.count === 1 ? '1 game' : `${g.count} games`}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
