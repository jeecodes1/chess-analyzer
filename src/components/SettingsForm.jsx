// The form at the top: where your games come from and how deep to analyse.
import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'

export default function SettingsForm({ settings, onChange, onRun, onRunLast, running }) {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const set = (field) => (e) =>
    onChange({ ...settings, [field]: e.target.type === 'number' ? Number(e.target.value) : e.target.value })

  return (
    <form
      className="card settings"
      onSubmit={(e) => {
        e.preventDefault()
        onRun()
      }}
    >
      <div className="row">
        <label>
          Games from
          <select value={settings.site} onChange={set('site')}>
            <option value="lichess">Lichess</option>
            <option value="chesscom">Chess.com</option>
            <option value="pgn">Paste PGN</option>
          </select>
        </label>
        <label>
          Your username
          <input value={settings.username} onChange={set('username')} placeholder="e.g. Jeevan123" required />
        </label>
        {settings.site !== 'pgn' && (
          <label>
            Number of games
            <input type="number" min="1" max="5000" value={settings.max} onChange={set('max')} />
          </label>
        )}
        <button type="submit" className="primary" disabled={running}>
          {running ? 'Analysing…' : 'Analyse my games'}
        </button>
        <button
          type="button"
          className="secondary"
          disabled={running}
          title={settings.site === 'pgn' ? 'Analyses the last game in the pasted text' : 'Analyses only your most recent game'}
          onClick={(e) => {
            // Use the browser's own check that the username box is filled in.
            if (e.currentTarget.form.reportValidity()) onRunLast()
          }}
        >
          Analyse my last game
        </button>
      </div>

      {settings.site === 'pgn' && (
        <textarea
          className="pgn"
          value={settings.pgn}
          onChange={set('pgn')}
          placeholder="Paste one or more games in PGN format here"
          rows={6}
        />
      )}

      <button type="button" className="link" onClick={() => setShowAdvanced(!showAdvanced)} aria-expanded={showAdvanced}>
        {showAdvanced ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />} Advanced settings
      </button>
      {showAdvanced && (
        <div className="row advanced">
          <label>
            Engine depth
            <input type="number" min="8" max="22" value={settings.depth} onChange={set('depth')} />
            <small>Higher is more accurate but slower. 14 is a good balance.</small>
          </label>
          <label>
            Theory source
            <select value={settings.mode} onChange={set('mode')}>
              <option value="book">Named openings list (fast, no login)</option>
              <option value="deep">Masters database (deeper, needs token)</option>
            </select>
          </label>
          <label className="grow">
            Lichess token (optional)
            <input
              type="password"
              value={settings.token}
              onChange={set('token')}
              placeholder="lip_…"
              autoComplete="off"
            />
            <small>
              Free. Create one at{' '}
              <a href="https://lichess.org/account/oauth/token" target="_blank" rel="noreferrer">
                lichess.org/account/oauth/token
              </a>{' '}
              with no boxes ticked. It unlocks the masters database. It is stored only in this browser.
            </small>
          </label>
        </div>
      )}
    </form>
  )
}
