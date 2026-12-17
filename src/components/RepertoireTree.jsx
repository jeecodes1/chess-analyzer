// Your repertoire as a clickable tree. Each line shows the move, how many of
// your games went that way, your score (wins + half the draws) and a mini
// board of the position. Branches only draw their children once you open
// them, so even 1000 games stay fast.
import { useState } from 'react'
import MiniBoard from './MiniBoard.jsx'

function Node({ node, depth, orientation, boardTheme }) {
  const kids = [...node.children.values()].sort((a, b) => b.count - a.count)
  const [open, setOpen] = useState(depth < 2)
  const pct = Math.round((node.points / node.count) * 100)
  const moveLabel =
    node.path.length === 0
      ? 'Start'
      : `${Math.ceil(node.path.length / 2)}${node.path.length % 2 ? '.' : '...'} ${node.san}`
  const label = (
    <span className="tree-label">
      <MiniBoard moves={node.path} orientation={orientation} theme={boardTheme} size={72} />
      <span>
        <b>{moveLabel}</b>
        <br />
        <span className="muted">
          {node.count} {node.count === 1 ? 'game' : 'games'}
        </span>{' '}
        <span className={`score ${pct >= 55 ? 'good' : pct <= 45 ? 'bad' : ''}`}>{pct}%</span>
      </span>
    </span>
  )
  if (!kids.length) return <div className="tree-leaf">{label}</div>
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{label}</summary>
      {open && (
        <div className="tree-children">
          {kids.map((k) => (
            <Node key={k.san} node={k} depth={depth + 1} orientation={orientation} boardTheme={boardTheme} />
          ))}
        </div>
      )}
    </details>
  )
}

export default function RepertoireTree({ tree, orientation = 'white', boardTheme }) {
  if (!tree.count) return null
  return (
    <div className="card">
      <h2>Your repertoire tree</h2>
      <p className="muted">
        The moves you and your opponents actually played (first 12 half-moves). Click a move to open its branch.
      </p>
      <div className="tree">
        <Node node={tree} depth={0} orientation={orientation} boardTheme={boardTheme} />
      </div>
    </div>
  )
}
