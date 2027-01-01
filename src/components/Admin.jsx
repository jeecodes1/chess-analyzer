// The admin page: everyone who has signed in, with a way to block them or
// delete their record. Only admins get here, and firestore.rules refuses the
// data to anyone else, even if they force this page open.
import { useEffect, useState } from 'react'
import { useUser } from './Account.jsx'
import { listUsers, setBlocked, deleteRecord, MOST_USERS } from '../lib/records.js'

const WEEK = 7 * 24 * 60 * 60 * 1000
const METHODS = { 'google.com': 'Google', password: 'Email and password' }
const day = (date) => date?.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) ?? 'Never'

export default function Admin() {
  const me = useUser()
  const [users, setUsers] = useState(null)
  const [openedAt] = useState(() => Date.now())
  const [search, setSearch] = useState('')
  const [deleting, setDeleting] = useState(null) // uid waiting for "yes, delete"
  const [busy, setBusy] = useState(null)
  const [problem, setProblem] = useState('')

  const loadUsers = () =>
    listUsers().then(setUsers, (e) => setProblem(`Couldn’t load the accounts (${e.code ?? e.message}). Reload the page to try again.`))
  useEffect(() => {
    loadUsers()
  }, [])

  // Runs one change, then shows its effect in the list.
  const change = async (user, action, apply) => {
    setBusy(user.uid)
    setProblem('')
    try {
      await action()
      setUsers((list) => apply(list))
      setDeleting(null)
    } catch (e) {
      setProblem(`That didn’t work for ${user.name} (${e.code ?? e.message}). Nothing was changed.`)
    } finally {
      setBusy(null)
    }
  }
  const toggleBlocked = (u) =>
    change(u, () => setBlocked(u.uid, !u.blocked), (list) => list.map((x) => (x.uid === u.uid ? { ...x, blocked: !u.blocked } : x)))
  const remove = (u) => change(u, () => deleteRecord(u.uid), (list) => list.filter((x) => x.uid !== u.uid))

  if (!users) return problem ? <div className="card error" role="alert">{problem}</div> : <p role="status">Loading accounts…</p>

  const recent = (field) => users.filter((u) => u[field] && openedAt - u[field] < WEEK).length
  const wanted = search.trim().toLowerCase()
  const shown = users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(wanted))

  return (
    <>
      <dl className="figures">
        <Figure label="Accounts" value={users.length === MOST_USERS ? `${MOST_USERS}+` : users.length} />
        <Figure label="Here in the last 7 days" value={recent('lastSeenAt')} />
        <Figure label="New in the last 7 days" value={recent('createdAt')} />
        <Figure label="Blocked" value={users.filter((u) => u.blocked).length} />
      </dl>
      <div className="card">
        <label className="admin-search">
          Find a person
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or email" />
        </label>
        {users.length === MOST_USERS && <p className="muted small">Only the {MOST_USERS} most recent visitors are listed.</p>}
        {problem && <p className="error" role="alert">{problem}</p>}
        {shown.length ? (
          <table className="data stacks admin-users">
            <thead>
              <tr>
                <th>Person</th>
                <th>Signs in with</th>
                <th>Joined</th>
                <th>Last here</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((u) => (
                <tr key={u.uid}>
                  <td>
                    <b>{u.name}</b> {u.blocked && <span className="badge blunder">Blocked</span>}
                    <div className="muted small">{u.email}</div>
                  </td>
                  <td data-label="Signs in with">{METHODS[u.provider] ?? u.provider}</td>
                  <td data-label="Joined">{day(u.createdAt)}</td>
                  <td data-label="Last here">{day(u.lastSeenAt)}</td>
                  <td>
                    <div className="admin-actions">
                      {u.uid === me?.uid ? (
                        <span className="muted">You</span>
                      ) : deleting === u.uid ? (
                        <>
                          <span>Delete this record for good?</span>
                          <button className="chip" disabled={busy === u.uid} onClick={() => remove(u)}>Delete</button>
                          <button className="chip" onClick={() => setDeleting(null)}>Keep</button>
                        </>
                      ) : (
                        <>
                          <button className="chip" disabled={busy === u.uid} onClick={() => toggleBlocked(u)}>
                            {u.blocked ? 'Unblock' : 'Block'}
                          </button>
                          {!u.blocked && <button className="chip" onClick={() => setDeleting(u.uid)}>Delete record</button>}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>{wanted ? 'Nobody matches that search.' : 'Nobody has signed in yet.'}</p>
        )}
        <p className="muted small">
          A blocked person sees a “This account is blocked” page when signed in. They can still use the site without an
          account. Deleting a record removes it from this list, but not the sign-in account: remove that under{' '}
          <a href="https://console.firebase.google.com/project/chess-analyzer-8e360/authentication/users" target="_blank" rel="noreferrer">
            Users in Firebase
          </a>
          .
        </p>
      </div>
    </>
  )
}

function Figure({ label, value }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
