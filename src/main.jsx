import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Gate from './Gate.jsx'
import { UserProvider } from './components/Account.jsx'
import { applyPageTheme } from './lib/themes.js'
import { load } from './lib/storage.js'

// Apply the saved theme before the first paint, so the page doesn't flash.
const saved = load('settings', {})
applyPageTheme(saved.themeVersion === 2 ? saved.theme : 'recap')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <UserProvider>
      <Gate />
    </UserProvider>
  </StrictMode>,
)
