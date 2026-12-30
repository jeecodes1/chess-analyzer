// One opening line, the way this site always shows it: the moves from the book
// sit on an unbroken rule in the book typeface, the rule stops where you left,
// and your own move follows with its chess annotation mark (?!, ? or ??).
import { severity } from '../lib/analyze.js'

const MARKS = { good: '', inaccuracy: '?!', mistake: '?', blunder: '??' }
export const markFor = (loss) => MARKS[severity(loss)]

// ["e4", "e5", "Nf3"] -> "1. e4 e5 2. Nf3"
const numbered = (line) => line.map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}.\u202f${san}` : san)).join(' ')

export default function BookLine({ line, played, loss = 0 }) {
  const no = Math.floor(line.length / 2) + 1
  return (
    <p className="book-line">
      {line.length > 0 && <span className="book-moves">{numbered(line)}</span>}{' '}
      <span className="left-move">
        {no}
        {line.length % 2 === 0 ? '.' : '…'}{'\u202f'}{played}
        {markFor(loss)}
      </span>
    </p>
  )
}
