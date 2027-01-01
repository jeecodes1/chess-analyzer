// The frame around every page: the sidebar on computers, the tab bar at the
// bottom on phones, and the full menu page the "Menu" tab opens.
import {
  BookOpen, ChartNoAxesColumn, ChevronRight, Download, Gauge, Grid2x2, History, House, ListTree, Menu, Play,
  Repeat2, Rows3, Settings2, ShieldUser, Swords, Table2, Target, TrendingUp, Users,
} from 'lucide-react'
import Account from './Account.jsx'

const ICONS = {
  menu: House, analyse: Download, last: History, games: Table2,
  drill: Target, mistakes: Repeat2, board: Grid2x2,
  repertoire: BookOpen, rates: TrendingUp, tree: ListTree, bands: ChartNoAxesColumn, summary: Gauge, recap: Play,
  bot: Swords, all: Rows3, settings: Settings2, play: Users, admin: ShieldUser, more: Menu,
}
function Icon({ id, size = 18 }) {
  const I = ICONS[id]
  return <I size={size} strokeWidth={1.75} aria-hidden="true" />
}

function NavButton({ id, title, active, onClick }) {
  return (
    <button className="nav-item" aria-current={active ? 'page' : undefined} onClick={onClick}>
      <Icon id={id} />
      <span>{title}</span>
    </button>
  )
}

export function Sidebar({ groups, view, onOpen, onHome }) {
  return (
    <div className="sidebar">
      <button className="brand" onClick={onHome}>
        <img src="./favicon.svg" alt="" className="logo" /> <span>Blunder Away</span>
      </button>
      <nav aria-label="Main">
        <NavButton id="menu" title="Home" active={view === 'menu'} onClick={onHome} />
        {groups.map((g) => (
          <section key={g.title}>
            <h2>{g.title}</h2>
            {g.items.map((m) => (
              <NavButton key={m.id} id={m.id} title={m.title} active={view === m.id} onClick={() => onOpen(m)} />
            ))}
          </section>
        ))}
      </nav>
      <Account />
    </div>
  )
}

const TABS = [
  ['menu', 'Home'],
  ['analyse', 'Games'],
  ['drill', 'Drill'],
  ['board', 'Study'],
  ['more', 'Menu'],
]
export function PhoneTabs({ view, onOpen }) {
  const active = TABS.some(([id]) => id === view) ? view : 'more'
  return (
    <nav className="phone-tabs" aria-label="Main">
      {TABS.map(([id, title]) => (
        <button key={id} aria-current={active === id ? 'page' : undefined} onClick={() => onOpen(id)}>
          <Icon id={id} size={21} />
          {title}
        </button>
      ))}
    </nav>
  )
}

export function MenuList({ groups, onOpen }) {
  return groups.map((g) => (
    <section key={g.title} className="menu-group">
      <h2>{g.title}</h2>
      <ul>
        {g.items.map((m) => (
          <li key={m.id}>
            <button className="menu-item" onClick={() => onOpen(m)}>
              <Icon id={m.id} size={20} />
              <span className="menu-text">
                <b>{m.title}</b>
                <span className="muted small">{m.desc}</span>
              </span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  ))
}
