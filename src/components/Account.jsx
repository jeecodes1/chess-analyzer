// Accounts: who is signed in, the sign-in panel, the home (landing) page and
// the name + Sign out button in the header.
import InstallApp, { AndroidDownload } from './InstallApp.jsx'
import MiniBoard from './MiniBoard.jsx'
import BookLine from './BookLine.jsx'
import { createContext, useContext, useEffect, useState } from 'react'
import {
  watchUser,
  signInWithGoogle,
  signInWithPassword,
  createAccount,
  sendPasswordReset,
  signInProblem,
  signOut,
  displayName,
  avatarOf,
} from '../lib/firebase.js'

// undefined = still checking, null = signed out, object = signed in
const UserContext = createContext(undefined)
export const useUser = () => useContext(UserContext)

// What the database says about the signed-in person: { admin, blocked }.
// Empty until it has answered, so the site never waits for it.
const NO_ACCESS = {}
const AccessContext = createContext(NO_ACCESS)
export const useAccess = () => useContext(AccessContext)

export function UserProvider({ children }) {
  const [user, setUser] = useState(undefined)
  const [access, setAccess] = useState({ uid: null, is: NO_ACCESS })
  useEffect(() => watchUser(setUser), [])
  useEffect(() => {
    if (!user) return
    let gone = false
    import('../lib/records.js')
      .then((records) => records.recordVisit(user))
      .then((is) => !gone && setAccess({ uid: user.uid, is }))
      .catch(() => {}) // No internet or no database: everything else still works.
    return () => {
      gone = true
    }
  }, [user])
  return (
    <UserContext.Provider value={user}>
      <AccessContext.Provider value={user && access.uid === user.uid ? access.is : NO_ACCESS}>{children}</AccessContext.Provider>
    </UserContext.Provider>
  )
}

// Shown instead of the site to someone an admin has blocked.
export function Blocked() {
  return (
    <main className="blocked-page">
      <h1>This account is blocked</h1>
      <p>The person who runs Blunder Away has blocked it. Contact them if you think that is a mistake.</p>
      <button className="secondary" onClick={() => signOut()}>
        Sign out
      </button>
    </main>
  )
}

// A friend's game link (?play=...) has to survive signing up, even if the
// page is reloaded on the way. So we remember it.
const PENDING = 'pendingPlay'
export function rememberGameLink() {
  const id = new URLSearchParams(location.search).get('play')
  if (id) localStorage.setItem(PENDING, JSON.stringify({ id, at: Date.now() }))
}
export function restoreGameLink() {
  const url = new URL(location.href)
  const raw = localStorage.getItem(PENDING)
  if (raw) {
    localStorage.removeItem(PENDING)
    const { id, at } = JSON.parse(raw)
    if (Date.now() - at < 60 * 60 * 1000 && !url.searchParams.get('play')) url.searchParams.set('play', id)
  }
  history.replaceState(null, '', url.toString())
}

// Google's own "G", in the colours its sign-in button rules ask for.
const GoogleMark = () => (
  <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
)

export function SignInPanel() {
  const [creating, setCreating] = useState(false) // new account, or signing in?
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState(null) // { kind: 'ok' | 'error', text }
  const [busy, setBusy] = useState(false)

  // Runs one sign-in step and shows what went wrong, if anything. When it
  // works, UserProvider notices the new user and the site opens by itself.
  const attempt = async (step, done) => {
    setBusy(true)
    setMsg(null)
    rememberGameLink()
    try {
      await step()
      if (done) setMsg({ kind: 'ok', text: done })
    } catch (error) {
      const text = signInProblem(error)
      if (text) setMsg({ kind: 'error', text })
    } finally {
      setBusy(false)
    }
  }
  const submit = (e) => {
    e.preventDefault()
    attempt(() => (creating ? createAccount : signInWithPassword)(email.trim(), password))
  }
  const forgot = () => {
    if (!email.trim()) return setMsg({ kind: 'error', text: 'Type your email above first, then choose Forgot password.' })
    attempt(
      () => sendPasswordReset(email.trim()),
      `If ${email.trim()} has an account, a link to set a new password is on its way. Check your spam folder too.`,
    )
  }
  return (
    <div className="signin-panel">
      {/* Not disabled while busy: closing Google's window can take a few
          seconds to register, and the person may want to try again. */}
      <button className="google-button wide" type="button" onClick={() => attempt(signInWithGoogle)}>
        <GoogleMark /> Continue with Google
      </button>
      <div className="or">or</div>
      <form onSubmit={submit}>
        <label>
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            required
            minLength={creating ? 6 : undefined}
            autoComplete={creating ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button className="secondary wide" type="submit" disabled={busy}>
          {creating ? 'Create account' : 'Sign in'}
        </button>
      </form>
      <div className="signin-links">
        <button
          type="button"
          className="text-button"
          onClick={() => {
            setCreating(!creating)
            setMsg(null)
          }}
        >
          {creating ? 'I already have an account' : 'Create an account'}
        </button>
        {!creating && (
          <button type="button" className="text-button" onClick={forgot} disabled={busy}>
            Forgot password
          </button>
        )}
      </div>
      <p role="status" className={msg?.kind === 'error' ? 'error small' : 'good small'}>
        {msg?.text}
      </p>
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
      {avatarOf(user) && <img src={avatarOf(user)} alt="" className="avatar" referrerPolicy="no-referrer" />}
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
