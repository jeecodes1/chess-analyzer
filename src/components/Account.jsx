// Accounts: who is signed in, the sign-in panel, the home (landing) page and
// the name + Sign out button in the header.
import InstallApp, { AndroidDownload } from './InstallApp.jsx'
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

// The home page for visitors who aren't signed in.
export function Landing({ onGuest }) {
  const invited = new URLSearchParams(location.search).get('play')
  return (
    <div className="landing">
      <div className="landing-hero">
        <h1><img src="./favicon.svg" alt="" className="logo" /> Blunder Away</h1>
        <p className="landing-sub">
          {invited
            ? 'A friend invited you to a game of chess. Sign in or create a free account to join.'
            : 'See the moment your games leave the well-known opening moves, what it costs you, and practise the better move.'}
        </p>
        <ul className="landing-points">
          <li>📉 Your most frequent opening mistakes, explained in plain English</li>
          <li>♟ A live Stockfish board to try better moves</li>
        </ul>
        <div className="landing-install">
          <InstallApp /> <AndroidDownload always />
        </div>
      </div>
      <div className="card landing-card">
        <h2>{invited ? 'Sign in to play' : 'Sign in or sign up'}</h2>
        <SignInPanel />
        {!invited && onGuest && (
          <div className="guest-try">
            <span className="muted small">Just looking?</span>
            <button className="secondary" onClick={onGuest}>
              Try it first, no account →
            </button>
          </div>
        )}
      </div>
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
