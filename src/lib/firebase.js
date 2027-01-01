// Sign-in, handled by Firebase Authentication (firebase.google.com, free plan).
// These values are meant to be public: they only tell the browser which
// Firebase project to talk to. Which websites may use it is decided by the
// "Authorized domains" list in the Firebase console, not by hiding this key.
import { initializeApp } from 'firebase/app'
import {
  getAuth,
  connectAuthEmulator,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
} from 'firebase/auth'

const firebaseConfig = {
  apiKey: 'AIzaSyDkTr5FqxXo0Jdj9InKIC8iMOkHW3pM-Rs',
  authDomain: 'chess-analyzer-8e360.firebaseapp.com',
  projectId: 'chess-analyzer-8e360',
  appId: '1:865863835887:web:6f2ed3367931e5f7af3b1a',
}

export const app = initializeApp(firebaseConfig)
const auth = getAuth(app)

// Only for automated tests on a developer's machine: a pretend Firebase.
if (import.meta.env.VITE_AUTH_EMULATOR) connectAuthEmulator(auth, import.meta.env.VITE_AUTH_EMULATOR)

// The site used Supabase for sign-in until December 2026. Remove its leftover
// sign-in token from this browser.
localStorage.removeItem('sb-lbwpvoypctnliemabhtn-auth-token')

// Calls back with the signed-in user, or null. Returns a function that stops it.
export const watchUser = (callback) => onAuthStateChanged(auth, callback)

// A pop-up rather than leaving the page: browsers that block third-party
// storage (Safari, Firefox) break the other way on sites outside Firebase.
export const signInWithGoogle = () => signInWithPopup(auth, new GoogleAuthProvider())

export const signInWithPassword = (email, password) => signInWithEmailAndPassword(auth, email, password)
export const createAccount = (email, password) => createUserWithEmailAndPassword(auth, email, password)
export const sendPasswordReset = (email) => sendPasswordResetEmail(auth, email)
export const signOut = () => firebaseSignOut(auth)

export const displayName = (user) => (user ? user.displayName || user.email?.split('@')[0] || 'Player' : null)
export const avatarOf = (user) => user?.photoURL ?? null

// Firebase reports problems as codes. Say what happened and what to do.
// null means the person closed the window themselves, which needs no message.
export function signInProblem(error) {
  switch (error?.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google window. Allow pop-ups for this site, then try again.'
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'That email and password don’t match an account. If you signed up with Google, use the Google button.'
    case 'auth/email-already-in-use':
      return 'That email already has an account. Sign in instead, or use the Google button if you signed up with Google.'
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Choose a longer password, with at least 6 characters.'
    case 'auth/invalid-email':
      return 'That doesn’t look like an email address. Check it and try again.'
    case 'auth/too-many-requests':
      return 'Too many tries. Wait a few minutes, or reset your password.'
    case 'auth/network-request-failed':
      return 'Can’t reach the sign-in service. Check your internet connection and try again.'
    case 'auth/unauthorized-domain':
      return 'Sign-in isn’t switched on for this web address yet. Add it to Authorized domains in Firebase.'
    default:
      return `Sign-in didn’t work (${error?.code ?? 'unknown problem'}). Try again.`
  }
}
