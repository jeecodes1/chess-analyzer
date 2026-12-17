// "Analysed so far": a running count shown under the board.
import { liveCount } from '../lib/liveEngine.js'

const fmt = (n) => n.toLocaleString()

export default function AnalysisCounter({ games }) {
  const moves = games.reduce((s, g) => s + g.moves.length, 0)
  const checked = games.filter((g) => g.judgedWith).length
  return (
    <div className="counter" aria-live="polite">
      <div>
        <b>{fmt(games.length)}</b>
        <span>games analysed</span>
      </div>
      <div>
        <b>{fmt(moves)}</b>
        <span>moves read</span>
      </div>
      <div>
        <b>{fmt(checked)}</b>
        <span>games checked by Stockfish</span>
      </div>
      <div>
        <b>{fmt(checked * 2 + liveCount())}</b>
        <span>positions evaluated</span>
      </div>
    </div>
  )
}
