// The home page is the sign-in page; the whole site appears once you're signed in.
import { useState } from 'react'
import App from './App.jsx'
import { Landing, useUser, restoreGameLink } from './components/Account.jsx'

export default function Gate() {
  const user = useUser()
  if (user === undefined) return <div className="landing-wait">Loading…</div>
  if (!user) return <Landing />
  return <SignedIn />
}

function SignedIn() {
  // Put back a friend's game link (if any) before the site reads it. Runs once.
  useState(() => restoreGameLink())
  return <App />
}
