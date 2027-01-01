// The Firebase database (Firestore): one small record per account, used by the
// admin page. What each person may read or change is decided by firestore.rules.
// Chess games and settings are not in here; they stay in the browser.
import { app, displayName } from './firebase.js'
import {
  getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  collection, query, orderBy, limit, serverTimestamp,
} from 'firebase/firestore/lite'

const db = getFirestore(app)
// Only for automated tests on a developer's machine, like "localhost:8080".
if (import.meta.env.VITE_FIRESTORE_EMULATOR) {
  const [host, port] = import.meta.env.VITE_FIRESTORE_EMULATOR.split(':')
  connectFirestoreEmulator(db, host, Number(port))
}

const HOUR = 60 * 60 * 1000

// Notes that this person was here, and returns { admin, blocked }.
export async function recordVisit(user) {
  const mine = doc(db, 'users', user.uid)
  const [record, adminMark] = await Promise.all([getDoc(mine), getDoc(doc(db, 'admins', user.uid))])
  const old = record.data()
  const access = { admin: adminMark.exists(), blocked: old?.blocked === true }
  if (access.blocked) return access
  if (old && Date.now() - old.lastSeenAt.toMillis() < HOUR) return access

  // The rules compare these with the sign-in token, so take them from there.
  const { claims, signInProvider } = await user.getIdTokenResult()
  const details = {
    name: displayName(user).slice(0, 100),
    email: claims.email,
    provider: signInProvider,
    lastSeenAt: serverTimestamp(),
  }
  // Failing to note a visit must not cost an admin their menu item.
  await (old ? updateDoc(mine, details) : setDoc(mine, { ...details, createdAt: serverTimestamp() })).catch(() => {})
  return access
}

// ---------- Admins only ----------
export const MOST_USERS = 500

export async function listUsers() {
  const found = await getDocs(query(collection(db, 'users'), orderBy('lastSeenAt', 'desc'), limit(MOST_USERS)))
  return found.docs.map((d) => {
    const u = d.data()
    return { ...u, uid: d.id, createdAt: u.createdAt?.toDate(), lastSeenAt: u.lastSeenAt?.toDate() }
  })
}
export const setBlocked = (uid, blocked) => updateDoc(doc(db, 'users', uid), { blocked })
export const deleteRecord = (uid) => deleteDoc(doc(db, 'users', uid))
