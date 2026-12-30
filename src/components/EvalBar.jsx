import { whiteShare, scoreText } from '../lib/evalScore.js'

// A vertical bar: the white part grows when White is better.
// (On phones shell.css lays it flat above the board.) The size uses the same curve as Lichess, so +1 pawn is about 59% white.
export default function EvalBar({ score, orientation = 'white' }) {
  const white = score ? whiteShare(score) : 50
  const flipped = orientation === 'black'
  const text = score ? scoreText(score) : '…'
  const whiteAhead = white >= 50
  return (
    <div className={`evalbar ${flipped ? 'flipped' : ''}`} title={`Evaluation ${text} (White's point of view)`}>
      <div className="evalbar-white" style={{ '--white': `${white}%` }} />
      <span className={`evalbar-text ${whiteAhead ? 'on-white' : 'on-black'}`}>{text}</span>
    </div>
  )
}
