// The home page is the sign-in page; the whole site appears once you're signed
// in, or after "Try it first" (guest mode, remembered in this browser).
import { useState } from 'react'
import App from './App.jsx'
import { Blocked, Landing, useAccess, useUser, restoreGameLink } from './components/Account.jsx'
import { load, save } from './lib/storage.js'

export default function Gate() {
  const user = useUser()
  const { blocked } = useAccess()
  const [guest, setGuest] = useState(() => load('guest', false))
  if (user === undefined) return <div className="landing-wait">Loading…</div>
  if (!user && !guest)
    return (
      <Landing
        onGuest={() => {
          save('guest', true)
          setGuest(true)
        }}
      />
    )
  if (blocked) return <Blocked />
  return <SignedIn />
}

function SignedIn() {
  // Put back a friend's game link (if any) before the site reads it. Runs once.
  useState(() => restoreGameLink())
  return <App />
}
