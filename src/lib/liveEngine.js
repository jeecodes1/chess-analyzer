// A second Stockfish that is "always on": whenever the board shows a new
// position, it stops what it was doing and starts thinking about the new one,
// sending updates as it searches deeper. It is separate from the engine in
// engine.js, so checking games and live analysis never wait for each other.
//
// Scores are converted to White's point of view (+ = good for White), which is
// what an evaluation bar shows.

const MULTIPV = 3 // how many candidate moves to show
const MAX_DEPTH = 24

let worker = null
let listener = null // function(lines) for the position currently analysed
let current = null // { fen, turn }
let pending = null // the position to start once the engine has stopped
let searching = false
let lines = []
let positionsAnalysed = 0 // for the counter under the board
export const liveCount = () => positionsAnalysed

function start(pos) {
  positionsAnalysed++
  current = pos
  lines = []
  searching = true
  worker.postMessage(`position fen ${pos.fen}`)
  worker.postMessage(`go depth ${MAX_DEPTH}`)
}

function onMessage(e) {
  const line = String(e.data)
  if (line.startsWith('bestmove')) {
    searching = false
    if (pending) {
      const next = pending
      pending = null
      start(next)
    }
    return
  }
  if (pending || !current || !line.startsWith('info') || !line.includes(' pv ')) return
  const depth = Number(line.match(/ depth (\d+)/)?.[1])
  const idx = Number(line.match(/ multipv (\d+)/)?.[1] ?? 1) - 1
  const cp = line.match(/score cp (-?\d+)/)
  const mate = line.match(/score mate (-?\d+)/)
  const flip = current.turn === 'w' ? 1 : -1 // UCI scores are for the side to move
  lines[idx] = {
    depth,
    cp: cp ? Number(cp[1]) * flip : null,
    mate: mate ? Number(mate[1]) * flip : null,
    pv: line.split(' pv ')[1].trim().split(' '),
  }
  // Only report complete sets (all candidate lines at this depth).
  if (idx === MULTIPV - 1 || lines.filter(Boolean).length === 1) listener?.({ fen: current.fen, lines: lines.filter(Boolean) })
}

export function analyse(fen, onUpdate) {
  if (!worker) {
    worker = new Worker(`${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`)
    worker.addEventListener('message', onMessage)
    worker.postMessage('uci')
    worker.postMessage(`setoption name MultiPV value ${MULTIPV}`)
    worker.postMessage('setoption name Hash value 64')
  }
  listener = onUpdate
  const pos = { fen, turn: fen.split(' ')[1] }
  if (searching) {
    pending = pos
    worker.postMessage('stop') // its "bestmove" answer then starts the new search
  } else {
    start(pos)
  }
}

export function stopAnalysis() {
  listener = null
  if (worker && searching) worker.postMessage('stop')
  pending = null
}
