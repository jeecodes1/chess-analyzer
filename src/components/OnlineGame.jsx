// Play a friend online: create a game, send the link, play live.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import Board from './Board.jsx'
import { hostGame, joinGame } from '../lib/online.js'
import { useUser } from './Account.jsx'
import { displayName } from '../lib/supabase.js'

const NO_ARROWS = []

function statusText(c, myColor, friend = 'Your friend') {
  const toMove = c.turn() === 'w' ? 'white' : 'black'
  const name = (col) => (col === myColor ? 'You' : friend)
  if (c.isCheckmate()) return { over: true, text: `Checkmate! ${toMove === myColor ? `${friend} wins.` : 'You win!'}` }
  if (c.isStalemate()) return { over: true, text: "Stalemate. It's a draw." }
  if (c.isInsufficientMaterial()) return { over: true, text: 'Draw: not enough pieces left to checkmate.' }
  if (c.isThreefoldRepetition()) return { over: true, text: 'Draw by threefold repetition.' }
  if (c.isDraw()) return { over: true, text: 'Draw by the 50-move rule.' }
  return { over: false, text: `${toMove === myColor ? 'Your move' : `${friend}'s move`}${c.inCheck() ? ` (${name(toMove)} ${toMove === myColor ? 'are' : 'is'} in check!)` : ''}.` }
}

export default function OnlineGame({ boardTheme, joinId }) {
  // phase: idle | waiting (host, link ready) | joining | playing | closed
  const [phase, setPhase] = useState(joinId ? 'joining' : 'idle')
  const [link, setLink] = useState('')
  const [error, setError] = useState('')
  const [myColor, setMyColor] = useState(joinId ? 'black' : 'white')
  const [moves, setMoves] = useState([])
  const [result, setResult] = useState(null)
  const [drawOffer, setDrawOffer] = useState(null) // 'sent' | 'received'
  const [copied, setCopied] = useState(false)
  const net = useRef(null)
  const user = useUser()
  const myName = displayName(user)
  const myNameRef = useRef(myName)
  myNameRef.current = myName
  const [friendName, setFriendName] = useState(null)
  const movesRef = useRef(moves)
  movesRef.current = moves

  const handlers = (amHost) => ({
    onOpen: (id) => {
      const url = new URL(location.href)
      url.search = ''
      url.searchParams.set('play', id)
      const peerhost = new URLSearchParams(location.search).get('peerhost')
      if (peerhost) url.searchParams.set('peerhost', peerhost)
      setLink(url.toString())
      setPhase('waiting')
    },
    onConnected: () => {
      setPhase('playing')
      setError('')
      net.current.send({ type: 'hello', name: myNameRef.current })
      if (amHost) net.current.send({ type: 'start', hostColor: myColorRef.current, moves: movesRef.current })
    },
    onMessage: (msg) => {
      if (msg.type === 'hello') setFriendName(msg.name || null)
      if (msg.type === 'start') {
        setMyColor(msg.hostColor === 'white' ? 'black' : 'white')
        setMoves(msg.moves ?? [])
        setResult(null)
      }
      if (msg.type === 'move') setMoves((m) => (m.length === msg.ply ? [...m, msg.san] : m))
      if (msg.type === 'resign') setResult('Your friend resigned. You win!')
      if (msg.type === 'draw-offer') setDrawOffer('received')
      if (msg.type === 'draw-accept') {
        setResult('Draw agreed.')
        setDrawOffer(null)
      }
      if (msg.type === 'draw-decline') setDrawOffer(null)
      if (msg.type === 'rematch') {
        setMyColor(msg.yourColor)
        setMoves([])
        setResult(null)
        setDrawOffer(null)
      }
    },
    onClosed: () => setPhase('closed'),
    onError: (text) => setError(text),
  })
  const myColorRef = useRef(myColor)
  myColorRef.current = myColor

  // Joining from a link starts by itself.
  useEffect(() => {
    if (!joinId) return
    net.current = joinGame(joinId, handlers(false))
    return () => net.current?.close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joinId])
  useEffect(() => () => net.current?.close(), [])

  const create = () => {
    setError('')
    net.current?.close()
    net.current = hostGame(handlers(true))
  }

  const { chess, lastMove } = useMemo(() => {
    const c = new Chess()
    let last
    for (const san of moves) {
      const m = c.move(san)
      last = [m.from, m.to]
    }
    return { chess: c, lastMove: last }
  }, [moves])
  const state = statusText(chess, myColor, friendName ?? 'Your friend')
  const myTurn = (chess.turn() === 'w' ? 'white' : 'black') === myColor
  const canMove = phase === 'playing' && myTurn && !state.over && !result

  const onMove = (uci) => {
    const c = new Chess(chess.fen())
    try {
      const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      net.current?.send({ type: 'move', san: m.san, ply: moves.length })
      setMoves([...moves, m.san])
    } catch {
      // illegal: ignore
    }
  }

  const copy = async () => {
    await navigator.clipboard?.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  const resign = () => {
    net.current?.send({ type: 'resign' })
    setResult('You resigned. Your friend wins.')
  }
  const offerDraw = () => {
    net.current?.send({ type: 'draw-offer' })
    setDrawOffer('sent')
  }
  const answerDraw = (yes) => {
    net.current?.send({ type: yes ? 'draw-accept' : 'draw-decline' })
    if (yes) setResult('Draw agreed.')
    setDrawOffer(null)
  }
  const rematch = () => {
    const mine = myColor === 'white' ? 'black' : 'white' // swap colours
    net.current?.send({ type: 'rematch', yourColor: myColor })
    setMyColor(mine)
    setMoves([])
    setResult(null)
    setDrawOffer(null)
  }

  if (phase === 'idle')
    return (
      <div className="online-start">
        <p>
          Play a friend on another phone or computer. Create a game, send them the link, and the game starts as soon
          as they open it. No sign-up needed{myName ? `; you're playing as ${myName}` : ', but if you sign in, your friend sees your name'}.
        </p>
        <div className="tp-buttons">
          <label className="chip">
            I play{' '}
            <select value={myColor} onChange={(e) => setMyColor(e.target.value)}>
              <option value="white">White</option>
              <option value="black">Black</option>
            </select>
          </label>
          <button className="primary" onClick={create}>
            Create game and get a link
          </button>
        </div>
        {error && <p className="error small">{error}</p>}
      </div>
    )

  const over = state.over || result
  return (
    <div className="two-player">
      <div className="tp-board">
        <Board
          key={boardTheme + (canMove ? '-live' : '-wait')}
          fen={chess.fen()}
          orientation={myColor}
          arrows={NO_ARROWS}
          lastMove={lastMove}
          theme={boardTheme}
          onMove={canMove ? onMove : undefined}
        />
      </div>
      <div className="tp-side">
        {phase === 'waiting' && (
          <div className="invite">
            <p className="tp-status">Send this link to your friend:</p>
            <div className="invite-row">
              <input readOnly value={link} onFocus={(e) => e.target.select()} />
              <button className="primary" onClick={copy}>
                {copied ? 'Copied!' : 'Copy link'}
              </button>
            </div>
            <p className="muted small">Keep this page open. The game starts when they open the link. You play {myColor}.</p>
          </div>
        )}
        {phase === 'joining' && !error && <p className="tp-status">Connecting to your friend's game…</p>}
        {phase === 'playing' && (
          <>
            <p className="online-dot">
              <span className="live-dot on" /> Connected · {myName ?? 'You'} ({myColor}) vs {friendName ?? 'your friend'}
            </p>
            <p className={`tp-status ${over ? 'over' : ''}`}>{result ?? state.text}</p>
          </>
        )}
        {phase === 'closed' && <p className="tp-status over">Your friend left the game.</p>}
        {error && <p className="error small">{error}</p>}

        {phase === 'playing' && !over && moves.length > 0 && (
          <div className="tp-buttons">
            <button className="chip" onClick={resign}>
              🏳 Resign
            </button>
            {drawOffer !== 'sent' && drawOffer !== 'received' && (
              <button className="chip" onClick={offerDraw}>
                🤝 Offer a draw
              </button>
            )}
            {drawOffer === 'sent' && <span className="muted small">Draw offered…</span>}
          </div>
        )}
        {drawOffer === 'received' && !over && (
          <div className="tp-buttons">
            <span>Your friend offers a draw.</span>
            <button className="chip" onClick={() => answerDraw(true)}>
              Accept
            </button>
            <button className="chip" onClick={() => answerDraw(false)}>
              Decline
            </button>
          </div>
        )}
        {phase === 'playing' && over && (
          <div className="tp-buttons">
            <button className="primary" onClick={rematch}>
              Rematch (swap colours)
            </button>
          </div>
        )}
        <ol className="tp-moves">
          {Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => (
            <li key={i}>
              <span className="tp-move">{moves[i * 2]}</span>
              {moves[i * 2 + 1] && <span className="tp-move">{moves[i * 2 + 1]}</span>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
