// "About this opening": the main idea, the plans, where to castle, and what
// actually happened in your own games.
import { ideasFor } from '../lib/openingIdeas.js'
import { castlingStats } from '../lib/castling.js'

const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0)

function CastleRow({ label, s, total }) {
  return (
    <div className="castle-row">
      <span className="castle-label">{label}</span>
      <div className="castle-bar" aria-hidden="true">
        <span className="k" style={{ width: `${pct(s.kingside, total)}%` }} />
        <span className="q" style={{ width: `${pct(s.queenside, total)}%` }} />
        <span className="n" style={{ width: `${pct(s.none, total)}%` }} />
      </div>
      <span className="castle-text">
        {pct(s.kingside, total)}% kingside · {pct(s.queenside, total)}% queenside · {pct(s.none, total)}% didn't castle
      </span>
    </div>
  )
}

export default function OpeningIdea({ name, games = [], compact = false }) {
  const info = ideasFor(name)
  const stats = castlingStats(games)
  const title = info?.variationNote ? `${info.family}: ${info.variation}` : info?.family ?? name.split(':')[0]
  const note = info?.variationNote ?? info?.familyNote

  return (
    <div className={`opening-idea ${compact ? 'compact' : 'card'}`}>
      <h3>About the {title}</h3>
      {note ? (
        <>
          <p>{note.idea}</p>
          {info.variationNote && info.familyNote && !compact && (
            <p className="muted small">
              <b>The opening in general:</b> {info.familyNote.idea}
            </p>
          )}
          <p>
            <b>Castling:</b> {note.castling}
          </p>
        </>
      ) : (
        <p className="muted">There are no notes for this opening yet. Your own castling habits in it are below.</p>
      )}
      {stats.games > 0 && (
        <div className="castle-stats">
          <div className="small muted">
            In your {stats.games} {stats.games === 1 ? 'game' : 'games'} here:
          </div>
          <CastleRow label="You" s={stats.you} total={stats.games} />
          <CastleRow label="Opponents" s={stats.opponent} total={stats.games} />
        </div>
      )}
    </div>
  )
}
