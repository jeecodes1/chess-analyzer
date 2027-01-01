// Supabase (supabase.com, free plan), used only by the hidden 2-player games.
// Sign-in is in firebase.js.
// The URL and "publishable" key below are meant to be public: they only let
// the website talk to Supabase. What a signed-in user may do is decided by
// Supabase's own rules, not by keeping this key secret.
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://lbwpvoypctnliemabhtn.supabase.co'
const SUPABASE_KEY = 'sb_publishable_hL6i9BcDJsyEWopdE76Vdw_qLLHsJE1'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})
