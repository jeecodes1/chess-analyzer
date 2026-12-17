// Your repertoire as a clickable tree. Each line shows the move, how many of
// your games went that way, and your score (wins + half the draws).
function Node({ node, depth }) {
  const kids = [...node.children.values()].sort((a, b) => b.count - a.count)
  const pct = Math.round((node.points / node.count) * 100)
  const label = (
    <span className="tree-label">
      <b>{node.san}</b> <span className="muted">{node.count} {node.count === 1 ? 'game' : 'games'}</span>{' '}
      <span className={`score ${pct >= 55 ? 'good' : pct <= 45 ? 'bad' : ''}`}>{pct}%</span>
    </span>
  )
  if (!kids.length) return <div className="tree-leaf">{label}</div>
  return (
    <details open={depth < 3}>
      <summary>{label}</summary>
      <div className="tree-children">
        {kids.map((k) => (
          <Node key={k.san} node={k} depth={depth + 1} />
        ))}
      </div>
    </details>
  )
}

export default function RepertoireTree({ tree }) {
  if (!tree.count) return null
  return (
    <div className="card">
      <h2>Your repertoire tree</h2>
      <p className="muted">The moves you and your opponents actually played (first 12 half-moves).</p>
      <div className="tree">
        <Node node={tree} depth={0} />
      </div>
    </div>
  )
}
