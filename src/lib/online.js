// Online games between two browsers.
//
// Both players join the same Supabase Realtime "channel" (named after the
// game) and send each other small messages like { type: 'move', san: 'e4' }.
// Messages go through Supabase's servers, so it works on any network
// (home wifi, mobile data, school or office networks).
//
// The host creates a game id; the link ?play=<id> lets a friend join.
import { supabase } from './supabase.js'

const newId = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6)

function open(gameId, role, handlers) {
  let connected = false
  let closed = false
  let retry = null
  const ch = supabase.channel(`chess-game-${gameId}`, {
    config: { broadcast: { self: false, ack: true }, presence: { key: role } },
  })
  const send = (msg) => ch.send({ type: 'broadcast', event: 'msg', payload: msg })
  const connect = () => {
    if (connected) return
    connected = true
    clearInterval(retry)
    handlers.onConnected?.()
  }

  ch.on('broadcast', { event: 'msg' }, ({ payload: msg }) => {
    // Handshake: the guest says "join" until the host answers "joined".
    if (msg.type === 'join') {
      if (role === 'host') {
        send({ type: 'joined' })
        connect()
      }
      return
    }
    if (msg.type === 'joined') {
      if (role === 'guest') connect()
      return
    }
    handlers.onMessage?.(msg)
  })
  ch.on('presence', { event: 'leave' }, ({ key }) => {
    if (key !== role && connected) handlers.onClosed?.()
  })
  ch.subscribe(async (status) => {
    if (status === 'SUBSCRIBED') {
      await ch.track({ role, at: Date.now() })
      if (role === 'host') handlers.onOpen?.(gameId)
      else {
        send({ type: 'join' })
        retry = setInterval(() => !connected && send({ type: 'join' }), 2000)
        setTimeout(() => {
          if (!connected && !closed) handlers.onError?.("Couldn't find that game. Ask your friend to keep their page open, or for a new link.")
        }, 20000)
      }
    } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
      handlers.onError?.("Couldn't reach the game server. Check your internet and try again.")
    }
  })
  return {
    send,
    close: () => {
      closed = true
      clearInterval(retry)
      supabase.removeChannel(ch)
    },
  }
}

// handlers: { onOpen(id), onConnected(), onMessage(msg), onClosed(), onError(text) }
export const hostGame = (handlers) => open(newId(), 'host', handlers)
export const joinGame = (gameId, handlers) => open(gameId, 'guest', handlers)
