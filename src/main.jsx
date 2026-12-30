import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/schibsted-grotesk'
import '@fontsource-variable/literata'
import './index.css'
import Gate from './Gate.jsx'
import { UserProvider } from './components/Account.jsx'
import { applyPageTheme } from './lib/themes.js'
import { load } from './lib/storage.js'

// Apply the saved theme before the first paint, so the page doesn't flash.
const saved = load('settings', {})
applyPageTheme(saved.themeVersion === 3 ? saved.theme : 'study')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <UserProvider>
      <Gate />
    </UserProvider>
  </StrictMode>,
)

// Turn on the service worker (public/sw.js) so the site can be installed as an
// app and opens offline. Only on the real site, not while developing.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'))
}
