// Stockfish running inside your browser.
//
// public/stockfish/ holds Stockfish 19 "lite single-threaded", compiled to
// WebAssembly (github.com/nmrugg/stockfish.js). It runs in a Web Worker, which
// is a background thread, so the page stays responsive while it thinks.
//
// We talk to it with the UCI protocol: plain text commands like
//   "position fen <fen>"  then  "go depth 14"
// and it answers with lines like
//   "info depth 14 ... score cp 35 ... pv e2e4 e7e5"  and finally  "bestmove e2e4"

let worker = null
let queue = Promise.resolve()

function getWorker() {
  if (!worker) {
    worker = new Worker(`${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`)
    worker.postMessage('uci')
    worker.postMessage('setoption name Hash value 32')
  }
  return worker
}

// Evaluate a position. Returns the score from the point of view of the side
// to move, in centipawns (100 = one pawn). Mates become +/- 10000.
// Calls are queued, because the engine can only think about one thing at a time.
export function evaluate(fen, depth = 14) {
  const job = queue.then(() => runEval(fen, depth))
  queue = job.catch(() => {})
  return job
}

function runEval(fen, depth) {
  return new Promise((resolve) => {
    const w = getWorker()
    let last = { score: 0, pv: [] }
    const onMessage = (e) => {
      const line = String(e.data)
      if (line.startsWith('info') && line.includes(' pv ')) {
        const cp = line.match(/score cp (-?\d+)/)
        const mate = line.match(/score mate (-?\d+)/)
        const pv = line.split(' pv ')[1].trim().split(' ')
        let score = last.score
        if (cp) score = Number(cp[1])
        if (mate) score = Number(mate[1]) > 0 ? 10000 : -10000
        last = { score, pv }
      } else if (line.startsWith('bestmove')) {
        w.removeEventListener('message', onMessage)
        const best = line.split(' ')[1]
        resolve({ score: last.score, bestMove: best === '(none)' ? null : best, pv: last.pv })
      }
    }
    w.addEventListener('message', onMessage)
    w.postMessage(`position fen ${fen}`)
    w.postMessage(`go depth ${depth}`)
  })
}

// Score every legal move in a position (for the side to move), worst first.
// Uses MultiPV: Stockfish searches all moves side by side.
// Returns [{ move: 'e2e4', score }], score in centipawns for the mover.
export function rankMoves(fen, depth = 8, count = 256) {
  const job = queue.then(() => runRank(fen, depth, count))
  queue = job.catch(() => {})
  return job
}

function runRank(fen, depth, count) {
  return new Promise((resolve) => {
    const w = getWorker()
    const best = new Map() // first move -> score
    const onMessage = (e) => {
      const line = String(e.data)
      if (line.startsWith('info') && line.includes(' multipv ') && line.includes(' pv ')) {
        const cp = line.match(/score cp (-?\d+)/)
        const mate = line.match(/score mate (-?\d+)/)
        const move = line.split(' pv ')[1].trim().split(' ')[0]
        let score = cp ? Number(cp[1]) : 0
        if (mate) score = Number(mate[1]) > 0 ? 10000 - Number(mate[1]) : -10000 - Number(mate[1])
        best.set(move, score)
      } else if (line.startsWith('bestmove')) {
        w.removeEventListener('message', onMessage)
        w.postMessage('setoption name MultiPV value 1')
        resolve([...best.entries()].map(([move, score]) => ({ move, score })).sort((a, b) => a.score - b.score))
      }
    }
    w.addEventListener('message', onMessage)
    w.postMessage(`setoption name MultiPV value ${count}`)
    w.postMessage(`position fen ${fen}`)
    w.postMessage(`go depth ${depth}`)
  })
}
