// The Sign in button at the top of the page, and the sign-in box it opens.
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase, signInWithGitHub, signInWithEmail, signOut, displayName, avatarOf } from '../lib/supabase.js'

const UserContext = createContext(null)
export const useUser = () => useContext(UserContext)

export function UserProvider({ children }) {
  const [user, setUser] = useState(null)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>
}

export default function Account() {
  const user = useUser()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState(null) // { kind: 'ok' | 'error', text }
  const [busy, setBusy] = useState(false)

  if (user)
    return (
      <div className="account">
        {avatarOf(user) && <img src={avatarOf(user)} alt="" className="avatar" />}
        <span className="account-name">{displayName(user)}</span>
        <button className="chip" onClick={() => signOut()}>
          Sign out
        </button>
      </div>
    )

  const github = async () => {
    setBusy(true)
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
    const { error } = await signInWithEmail(email.trim())
    setBusy(false)
    setMsg(
      error
        ? { kind: 'error', text: error.message }
        : { kind: 'ok', text: `Check ${email.trim()} for a sign-in link. Open it on this device.` },
    )
  }

  return (
    <div className="account">
      <button className="secondary" onClick={() => setOpen(true)}>
        Sign in / Sign up
      </button>
      {open && (
        <div className="modal-back" onClick={() => setOpen(false)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Sign in">
            <button className="close-x" onClick={() => setOpen(false)} aria-label="Close">
              ×
            </button>
            <h2>Sign in or create an account</h2>
            <p className="muted small">Free. Your name shows up when you play friends online.</p>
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
            <p className="muted small">No password needed: the link signs you in, and creates your account the first time.</p>
            {msg && <p className={msg.kind === 'error' ? 'error small' : 'good small'}>{msg.text}</p>}
          </div>
        </div>
      )}
    </div>
  )
}
