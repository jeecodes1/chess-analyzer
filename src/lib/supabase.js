// Sign-in, handled by Supabase (supabase.com, free plan).
// The URL and "publishable" key below are meant to be public: they only let
// the website talk to Supabase. What a signed-in user may do is decided by
// Supabase's own rules, not by keeping this key secret.
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://lbwpvoypctnliemabhtn.supabase.co'
const SUPABASE_KEY = 'sb_publishable_hL6i9BcDJsyEWopdE76Vdw_qLLHsJE1'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

// Where Supabase sends people back after signing in: this same page.
const backHere = () => location.origin + location.pathname

export const signInWithGitHub = () =>
  supabase.auth.signInWithOAuth({ provider: 'github', options: { redirectTo: backHere() } })

// Emails a one-click sign-in link. New emails get an account automatically.
export const signInWithEmail = (email) =>
  supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: backHere(), shouldCreateUser: true } })

export const signOut = () => supabase.auth.signOut()

// A display name for a signed-in user.
export function displayName(user) {
  if (!user) return null
  const m = user.user_metadata ?? {}
  return m.user_name || m.preferred_username || m.full_name || m.name || user.email?.split('@')[0] || 'Player'
}
export const avatarOf = (user) => user?.user_metadata?.avatar_url ?? null
