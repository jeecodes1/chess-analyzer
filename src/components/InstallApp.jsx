// "Install app" button. Phones and computers can install this website as an
// app (its own icon, its own window, opens offline). Chrome, Edge and Android
// let us show their install box from a button. iPhone/iPad Safari doesn't, so
// there we show the two taps it needs instead.
import { useEffect, useState } from 'react'

// Chrome fires this event once, early, so catch it before React is ready.
let savedPrompt = null
const listeners = new Set()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // we show our own button instead of the browser's banner
    savedPrompt = e
    listeners.forEach((fn) => fn())
  })
  window.addEventListener('appinstalled', () => {
    savedPrompt = null
    listeners.forEach((fn) => fn())
  })
}

const isInstalled = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) // iPadOS says "Mac"

// Android phones can also download the app file (APK) straight from the site.
const isAndroid = () => /android/i.test(navigator.userAgent)
export function AndroidDownload({ always = false }) {
  if (isInstalled() || (!always && !isAndroid())) return null
  return (
    <a className="chip install-app" href="./blunder-away.apk" download="BlunderAway.apk">
      🤖 Download Android app
    </a>
  )
}

export default function InstallApp() {
  const [, redraw] = useState(0)
  const [showHelp, setShowHelp] = useState(false)
  useEffect(() => {
    const fn = () => redraw((n) => n + 1)
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, [])

  if (isInstalled()) return null // already running as the app

  if (savedPrompt) {
    return (
      <button
        className="chip install-app"
        onClick={async () => {
          const p = savedPrompt
          savedPrompt = null
          await p.prompt()
          redraw((n) => n + 1)
        }}
      >
        📲 Install app
      </button>
    )
  }

  if (isIOS()) {
    return (
      <span className="install-app-wrap">
        <button className="chip install-app" onClick={() => setShowHelp((v) => !v)}>
          📲 Install app
        </button>
        {showHelp && (
          <span className="install-help card">
            In Safari, tap <b>Share</b> (the square with an arrow), then <b>Add to Home Screen</b>.
          </span>
        )}
      </span>
    )
  }

  return null // browser can't install apps (or it's already installed)
}
