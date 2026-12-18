// "Play a game": on one device, or online with a friend via a link.
import { useState } from 'react'
import TwoPlayerBoard from './TwoPlayerBoard.jsx'
import OnlineGame from './OnlineGame.jsx'

export const joinIdFromUrl = () => new URLSearchParams(location.search).get('play')

export default function PlaySection({ boardTheme }) {
  const joinId = joinIdFromUrl()
  const [mode, setMode] = useState(joinId ? 'online' : 'local')
  return (
    <div className="play-section">
      <div className="tabs">
        <button className={`chip ${mode === 'local' ? 'active' : ''}`} onClick={() => setMode('local')}>
          Same device
        </button>
        <button className={`chip ${mode === 'online' ? 'active' : ''}`} onClick={() => setMode('online')}>
          🌐 Online with a friend
        </button>
      </div>
      {mode === 'local' ? <TwoPlayerBoard boardTheme={boardTheme} /> : <OnlineGame boardTheme={boardTheme} joinId={joinId} />}
    </div>
  )
}
