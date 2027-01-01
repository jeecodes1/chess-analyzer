// Checks firestore.rules against a pretend Firebase on this computer.
// How to run it: see "Admin panel" in README.md.
import { test, before, beforeEach, after } from 'node:test'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, collection, serverTimestamp, Timestamp } from 'firebase/firestore'

let env
const as = (uid, provider = 'google.com') =>
  env.authenticatedContext(uid, { email: `${uid}@example.com`, firebase: { sign_in_provider: provider } }).firestore()
const record = (uid, more = {}) => ({
  name: uid, email: `${uid}@example.com`, provider: 'google.com',
  createdAt: serverTimestamp(), lastSeenAt: serverTimestamp(), ...more,
})

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-blunder-away',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  })
})
after(() => env.cleanup())
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore()
    const old = { createdAt: Timestamp.fromMillis(1), lastSeenAt: Timestamp.fromMillis(1) }
    await setDoc(doc(db, 'admins/boss'), { role: 'owner' })
    for (const uid of ['boss', 'ann']) await setDoc(doc(db, 'users', uid), record(uid, old))
    await setDoc(doc(db, 'users/bad'), record('bad', { ...old, blocked: true }))
    await setDoc(doc(db, 'supabaseBackup/rated_games/rows/1'), { result: 'white' })
  })
})

test('visitors who are not signed in get nothing', async () => {
  const db = env.unauthenticatedContext().firestore()
  for (const path of ['users/ann', 'admins/boss', 'ratings/ann', 'supabaseBackup/rated_games/rows/1'])
    await assertFails(getDoc(doc(db, path)))
  await assertFails(setDoc(doc(db, 'users/x'), record('x')))
})

test('a person can create, read and refresh their own record', async () => {
  await assertSucceeds(setDoc(doc(as('new'), 'users/new'), record('new')))
  await assertSucceeds(getDoc(doc(as('new'), 'users/new')))
  await assertSucceeds(updateDoc(doc(as('ann'), 'users/ann'), { name: 'Ann', lastSeenAt: serverTimestamp() }))
})

test('a person cannot see or touch anyone else', async () => {
  const db = as('ann')
  await assertFails(getDoc(doc(db, 'users/boss')))
  await assertFails(getDocs(collection(db, 'users')))
  await assertFails(updateDoc(doc(db, 'users/boss'), { name: 'x', lastSeenAt: serverTimestamp() }))
  await assertFails(deleteDoc(doc(db, 'users/boss')))
  await assertFails(deleteDoc(doc(db, 'users/ann')))
  await assertFails(getDoc(doc(db, 'supabaseBackup/rated_games/rows/1')))
  await assertFails(setDoc(doc(db, 'ratings/ann'), { rating: 3000 }))
})

test('a person cannot lie in their own record', async () => {
  for (const lie of [{ email: 'boss@example.com' }, { provider: 'password' }, { blocked: false }, { supabaseId: '1' },
    { createdAt: Timestamp.fromMillis(1) }, { name: 'x'.repeat(101) }])
    await assertFails(setDoc(doc(as('new'), 'users/new'), record('new', lie)))
  for (const lie of [{ blocked: true }, { supabaseId: '1' }, { createdAt: serverTimestamp() }])
    await assertFails(updateDoc(doc(as('ann'), 'users/ann'), { ...lie, lastSeenAt: serverTimestamp() }))
})

test('nobody can make an admin from the website', async () => {
  for (const uid of ['ann', 'boss']) {
    await assertFails(setDoc(doc(as(uid), 'admins/ann'), { role: 'owner' }))
    await assertFails(deleteDoc(doc(as(uid), 'admins/boss')))
  }
  await assertFails(getDoc(doc(as('ann'), 'admins/boss')))
  await assertSucceeds(getDoc(doc(as('ann'), 'admins/ann')))
})

test('a blocked person can read their record but not change or replace it', async () => {
  const db = as('bad')
  await assertSucceeds(getDoc(doc(db, 'users/bad')))
  await assertFails(updateDoc(doc(db, 'users/bad'), { lastSeenAt: serverTimestamp() }))
  await assertFails(updateDoc(doc(db, 'users/bad'), { blocked: false }))
  await assertFails(deleteDoc(doc(db, 'users/bad')))
  await assertFails(setDoc(doc(db, 'users/bad'), record('bad')))
})

test('an admin can list, block, unblock and delete, and nothing more', async () => {
  const db = as('boss')
  await assertSucceeds(getDocs(collection(db, 'users')))
  await assertSucceeds(getDoc(doc(db, 'supabaseBackup/rated_games/rows/1')))
  await assertSucceeds(updateDoc(doc(db, 'users/ann'), { blocked: true }))
  await assertFails(deleteDoc(doc(db, 'users/ann')))
  await assertSucceeds(updateDoc(doc(db, 'users/ann'), { blocked: false }))
  await assertFails(updateDoc(doc(db, 'users/ann'), { email: 'x@example.com' }))
  await assertSucceeds(deleteDoc(doc(db, 'users/ann')))
  await assertFails(updateDoc(doc(db, 'users/boss'), { blocked: true }))
  await assertFails(deleteDoc(doc(db, 'users/boss')))
})
