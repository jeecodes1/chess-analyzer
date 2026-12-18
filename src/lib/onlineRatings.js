// Ratings for online games, stored in Supabase (see supabase/ratings.sql).
//
// Elo:  expected score E = 1 / (1 + 10^((opponent − you) / 400))
//       new rating     R' = R + K × (S − E),  S = 1 win, ½ draw, 0 loss,  K = 32
import { supabase } from './supabase.js'

export const START_RATING = 1200
export const K = 32

export const expected = (me, opp) => 1 / (1 + Math.pow(10, (opp - me) / 400))
// How much you'd gain or lose for a win, draw and loss.
export function stakes(me, opp) {
  const e = expected(me, opp)
  return { win: Math.round(K * (1 - e)), draw: Math.round(K * (0.5 - e)), loss: Math.round(K * (0 - e)) }
}

export async function ensureProfile(name) {
  const { data, error } = await supabase.rpc('ensure_profile', { p_name: name })
  if (error) throw new Error(setupHint(error))
  return data
}

export async function getRating(id) {
  const { data, error } = await supabase.from('profiles').select('rating, games').eq('id', id).maybeSingle()
  if (error) throw new Error(setupHint(error))
  return data ?? { rating: START_RATING, games: 0 }
}

export async function finishGame({ id, white, black, result, moves }) {
  const { data, error } = await supabase.rpc('finish_game', {
    p_id: id,
    p_white: white,
    p_black: black,
    p_result: result,
    p_moves: moves,
  })
  if (error) throw new Error(setupHint(error))
  return data
}

export async function topPlayers(limit = 10) {
  const { data, error } = await supabase
    .from('profiles')
    .select('name, rating, games, wins, draws, losses')
    .gt('games', 0)
    .order('rating', { ascending: false })
    .limit(limit)
  if (error) throw new Error(setupHint(error))
  return data
}

function setupHint(error) {
  const m = error.message ?? String(error)
  if (/does not exist|schema cache|Could not find/i.test(m)) return 'Ratings are not set up in the database yet.'
  return m
}
