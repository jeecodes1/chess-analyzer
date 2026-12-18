// The two theme menus at the top right, with a small preview of each board.
import { PAGE_THEMES, BOARD_THEMES, MATCHING_BOARD } from '../lib/themes.js'

export default function ThemePicker({ settings, onChange }) {
  const board = BOARD_THEMES[settings.board] ?? BOARD_THEMES.brown
  return (
    <div className="theme-picker">
      <label>
        Theme
        <select value={settings.theme} onChange={(e) => {
            const theme = e.target.value
            onChange({ ...settings, theme, board: MATCHING_BOARD[theme] ?? settings.board })
          }}>
          {Object.entries(PAGE_THEMES).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Board
        <span className="board-select">
          <span className="swatch" aria-hidden="true">
            <i style={{ background: board.light }} />
            <i style={{ background: board.dark }} />
            <i style={{ background: board.dark }} />
            <i style={{ background: board.light }} />
          </span>
          <select value={settings.board} onChange={(e) => onChange({ ...settings, board: e.target.value })}>
            {Object.entries(BOARD_THEMES).map(([id, t]) => (
              <option key={id} value={id}>
                {t.name}
              </option>
            ))}
          </select>
        </span>
      </label>
    </div>
  )
}
