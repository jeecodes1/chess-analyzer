// Accounts: who is signed in, the sign-in panel, the home (landing) page and
// the name + Sign out button in the header.
import InstallApp, { AndroidDownload } from './InstallApp.jsx'
import MiniBoard from './MiniBoard.jsx'
import BookLine from './BookLine.jsx'
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase, signInWithGitHub, signInWithEmail, signOut, displayName, avatarOf } from '../lib/supabase.js'

// undefined = still checking, null = signed out, object = signed in
const UserContext = createContext(undefined)
export const useUser = () => useContext(UserContext)

export function UserProvider({ children }) {
  const [user, setUser] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>
}

// A friend's game link (?play=...) has to survive signing up, which leaves
// the page (GitHub) or opens a new tab (email link). So we remember it.
const PENDING = 'pendingPlay'
export function rememberGameLink() {
  const id = new URLSearchParams(location.search).get('play')
  if (id) localStorage.setItem(PENDING, JSON.stringify({ id, at: Date.now() }))
}
export function restoreGameLink() {
  const url = new URL(location.href)
  // Clean up what Supabase leaves in the address after signing in.
  for (const k of ['code', 'error', 'error_code', 'error_description']) url.searchParams.delete(k)
  const raw = localStorage.getItem(PENDING)
  if (raw) {
    localStorage.removeItem(PENDING)
    const { id, at } = JSON.parse(raw)
    if (Date.now() - at < 60 * 60 * 1000 && !url.searchParams.get('play')) url.searchParams.set('play', id)
  }
  history.replaceState(null, '', url.toString())
}

export function SignInPanel() {
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState(null) // { kind: 'ok' | 'error', text }
  const [busy, setBusy] = useState(false)
  const github = async () => {
    setBusy(true)
    rememberGameLink()
    const { error } = await signInWithGitHub()
    if (error) {
      setMsg({ kind: 'error', text: error.message })
      setBusy(false)
    }
  }
  const sendLink = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    rememberGameLink()
    const { error } = await signInWithEmail(email.trim())
    setBusy(false)
    setMsg(
      error
        ? { kind: 'error', text: error.message }
        : { kind: 'ok', text: `Check ${email.trim()} for a sign-in link and open it on this device.` },
    )
  }
  return (
    <div className="signin-panel">
      <button className="primary wide" onClick={github} disabled={busy}>
        Continue with GitHub
      </button>
      <div className="or">or</div>
      <form onSubmit={sendLink}>
        <label>
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </label>
        <button className="secondary wide" type="submit" disabled={busy || !email}>
          Email me a sign-in link
        </button>
      </form>
      <p className="muted small">No password needed. The link signs you in, and creates your account the first time.</p>
      {msg && <p className={msg.kind === 'error' ? 'error small' : 'good small'}>{msg.text}</p>}
    </div>
  )
}

// A real example for the sign-in page: Black meets 4. Ng5 with 4…h6, a move
// that isn't in the book. White takes on f7; 4…d5 was the answer.
const EXAMPLE = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5']

// The home page for visitors who aren't signed in.
export function Landing({ onGuest }) {
  const invited = new URLSearchParams(location.search).get('play')
  return (
    <div className="landing">
      <main className="landing-story">
        <div className="landing-brand">
          <img src="./favicon.svg" alt="" /> Blunder Away
        </div>
        <div className="landing-lead">
          <h1>{invited ? 'A friend wants to play you.' : 'Find the move where your opening goes wrong.'}</h1>
          <p>
            {invited
              ? 'Sign in or create a free account to join the game.'
              : 'Load your Lichess or Chess.com games. Stockfish checks the first move you made without the book, and you practise the better one.'}
          </p>
        </div>
        <figure className="landing-example">
          <MiniBoard moves={EXAMPLE} orientation="black" theme="lamp" wrong="h6" lit="d5" />
          <figcaption>
            <BookLine line={EXAMPLE} played="h6" loss={300} />
            <p>
              The book ends here, and 4…h6 lets the knight take on f7. The better move is{' '}
              <span className="lit-move">d5</span>, blocking the bishop.
            </p>
          </figcaption>
        </figure>
      </main>
      <aside className="landing-signin">
        <div className="landing-signin-inner">
          <h2>{invited ? 'Sign in to play' : 'Sign in or create an account'}</h2>
          <SignInPanel />
          {!invited && onGuest && (
            <div className="guest-try">
              <p>Want to look around first?</p>
              <button className="secondary wide" onClick={onGuest}>
                Try it without an account
              </button>
            </div>
          )}
          <div className="landing-install">
            <InstallApp /> <AndroidDownload always />
          </div>
        </div>
      </aside>
    </div>
  )
}

// Header: your name and Sign out.
export default function Account() {
  const user = useUser()
  if (!user)
    return (
      <div className="account">
        <span className="account-name">Guest</span>
        <button
          className="chip"
          onClick={() => {
            localStorage.removeItem('guest')
            location.reload()
          }}
        >
          Sign in
        </button>
      </div>
    )
  return (
    <div className="account">
      {avatarOf(user) && <img src={avatarOf(user)} alt="" className="avatar" />}
      <span className="account-name">{displayName(user)}</span>
      <button className="chip" onClick={() => {
          localStorage.removeItem('guest')
          signOut()
        }}>
        Sign out
      </button>
    </div>
  )
}
