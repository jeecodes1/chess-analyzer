// Play a friend online: create a game, send the link, play live.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import Board from './Board.jsx'
import { hostGame, joinGame } from '../lib/online.js'
import { useUser } from './Account.jsx'
import { displayName } from '../lib/firebase.js'
import { ensureProfile, getRating, finishGame, stakes, topPlayers, START_RATING, K } from '../lib/onlineRatings.js'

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
  const [friendUid, setFriendUid] = useState(null)
  const myUid = user?.uid ?? null
  const myUidRef = useRef(myUid)
  myUidRef.current = myUid
  const [hostId, setHostId] = useState(joinId ?? null) // names the game, for ratings
  const [round, setRound] = useState(1) // game number in this session (rematches)
  const [ratings, setRatings] = useState({}) // uid -> rating
  const [change, setChange] = useState(null) // { before, after } for me, after a rated game
  const [ratingError, setRatingError] = useState('')
  const recorded = useRef(new Set())
  const movesRef = useRef(moves)
  movesRef.current = moves

  const handlers = (amHost) => ({
    onOpen: (id) => {
      setHostId(id)
      const url = new URL(location.href)
      url.search = ''
      url.searchParams.set('play', id)
      setLink(url.toString())
      setPhase('waiting')
    },
    onConnected: () => {
      setPhase('playing')
      setError('')
      net.current.send({ type: 'hello', name: myNameRef.current, uid: myUidRef.current })
      if (amHost) net.current.send({ type: 'start', hostColor: myColorRef.current, moves: movesRef.current })
    },
    onMessage: (msg) => {
      if (msg.type === 'hello') {
        setFriendName(msg.name || null)
        setFriendUid(msg.uid || null)
      }
      if (msg.type === 'start') {
        setMyColor(msg.hostColor === 'white' ? 'black' : 'white')
        setMoves(msg.moves ?? [])
        setResult(null)
      }
      if (msg.type === 'move') setMoves((m) => (m.length === msg.ply ? [...m, msg.san] : m))
      if (msg.type === 'resign') setResult({ text: 'Your friend resigned. You win!', winner: myColorRef.current })
      if (msg.type === 'draw-offer') setDrawOffer('received')
      if (msg.type === 'draw-accept') {
        setResult({ text: 'Draw agreed.', winner: 'draw' })
        setDrawOffer(null)
      }
      if (msg.type === 'draw-decline') setDrawOffer(null)
      if (msg.type === 'rematch') {
        setRound((r) => r + 1)
        setChange(null)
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

  // ----- Ratings (only when both players are signed in) -----
  const rated = !!(myUid && friendUid && myUid !== friendUid)
  useEffect(() => {
    if (!myUid) return
    ensureProfile(myName).catch((e) => setRatingError(e.message))
  }, [myUid, myName])
  const loadRatings = () => {
    if (!rated) return
    Promise.all([getRating(myUid), getRating(friendUid)])
      .then(([a, b]) => setRatings({ [myUid]: a.rating, [friendUid]: b.rating }))
      .catch((e) => setRatingError(e.message))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(loadRatings, [rated, myUid, friendUid])
  const winner = result?.winner ?? (chess.isCheckmate() ? (chess.turn() === 'w' ? 'black' : 'white') : state.over ? 'draw' : null)
  useEffect(() => {
    if (!rated || !winner || !hostId) return
    const id = `${hostId}-${round}`
    if (recorded.current.has(id)) return
    recorded.current.add(id)
    const white = myColor === 'white' ? myUid : friendUid
    const black = myColor === 'white' ? friendUid : myUid
    finishGame({ id, white, black, result: winner, moves: moves.join(' ') })
      .then((r) => {
        const before = myColor === 'white' ? r.white_before : r.black_before
        const after = myColor === 'white' ? r.white_after : r.black_after
        setChange({ before, after })
        setRatings({ [white]: r.white_after, [black]: r.black_after })
      })
      .catch((e) => setRatingError(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rated, winner, hostId, round])
  const myRating = ratings[myUid] ?? START_RATING
  const friendRating = ratings[friendUid] ?? START_RATING
  const st = stakes(myRating, friendRating)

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
    setResult({ text: 'You resigned. Your friend wins.', winner: myColor === 'white' ? 'black' : 'white' })
  }
  const offerDraw = () => {
    net.current?.send({ type: 'draw-offer' })
    setDrawOffer('sent')
  }
  const answerDraw = (yes) => {
    net.current?.send({ type: yes ? 'draw-accept' : 'draw-decline' })
    if (yes) setResult({ text: 'Draw agreed.', winner: 'draw' })
    setDrawOffer(null)
  }
  const rematch = () => {
    const mine = myColor === 'white' ? 'black' : 'white' // swap colours
    net.current?.send({ type: 'rematch', yourColor: myColor })
    setRound((r) => r + 1)
    setChange(null)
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
        <Leaderboard />
        <details className="elo-help">
          <summary>How ratings work</summary>
          <p className="small">
            Games between two signed-in players are rated with the <b>Elo</b> system. Everyone starts at {START_RATING}.
            Before a game, your <i>expected score</i> is E = 1 / (1 + 10<sup>(opponent − you) / 400</sup>). After it,
            your new rating is R + {K} × (S − E), where S is 1 for a win, ½ for a draw and 0 for a loss. Beating a
            stronger player gains more; losing to a weaker one costs more. The points one player gains, the other
            loses.
          </p>
        </details>
      </div>
    )

  const over = state.over || result
  return (
    <div className="two-player">
      <div className="tp-board board-overlay-wrap">
        {phase !== 'playing' && (
          <div className="board-overlay">
            {phase === 'waiting' ? 'Waiting for your friend to open the link…' : phase === 'joining' ? 'Connecting…' : 'Game ended'}
          </div>
        )}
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
              <span className="live-dot on" /> Connected · {myName ?? 'You'}
              {rated && ` (${myRating})`} as {myColor} vs {friendName ?? 'your friend'}
              {rated && ` (${friendRating})`}
            </p>
            <p className={`tp-status ${over ? 'over' : ''}`}>{result?.text ?? state.text}</p>
            {rated && !over && (
              <p className="muted small">
                Rated game · win <span className="good">+{st.win}</span> · draw {st.draw >= 0 ? `+${st.draw}` : st.draw} · loss{' '}
                <span className="bad">{st.loss}</span>
              </p>
            )}
            {rated && change && (
              <p className="rating-change">
                Your rating: {change.before} → <b>{change.after}</b>{' '}
                <span className={change.after >= change.before ? 'good' : 'bad'}>
                  ({change.after >= change.before ? '+' : ''}
                  {change.after - change.before})
                </span>
              </p>
            )}
            {!rated && (
              <p className="muted small">Unrated game: both players need to be signed in for ratings.</p>
            )}
            {ratingError && <p className="error small">Ratings: {ratingError}</p>}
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

function Leaderboard() {
  const [rows, setRows] = useState(null)
  useEffect(() => {
    topPlayers(10)
      .then(setRows)
      .catch(() => setRows([]))
  }, [])
  if (!rows?.length) return null
  return (
    <div className="leaderboard">
      <h3>Top rated players</h3>
      <ol>
        {rows.map((r, i) => (
          <li key={i}>
            <b>{r.name ?? 'Player'}</b> {r.rating}{' '}
            <span className="muted small">
              ({r.wins}W {r.draws}D {r.losses}L)
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
