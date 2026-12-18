// Online games between two browsers, with no accounts and no server of our own.
//
// PeerJS (peerjs.com) uses WebRTC to connect two browsers directly. The free
// public PeerJS server only introduces them to each other; after that the
// moves travel straight between the two players.
//
// The host creates a game and gets an id; the link ?play=<id> lets a friend
// join. Messages are small objects like { type: 'move', san: 'e4' }.
import Peer from 'peerjs'

// For testing you can point at your own PeerJS server with ?peerhost=host:port
function peerOptions() {
  const custom = new URLSearchParams(location.search).get('peerhost')
  if (!custom) return { debug: 0 }
  const [host, port] = custom.split(':')
  return { host, port: Number(port), path: '/', secure: false, debug: 0 }
}

const newId = () => 'lofym-' + Math.random().toString(36).slice(2, 10)

// handlers: { onOpen(id), onConnected(), onMessage(msg), onClosed(), onError(text) }
export function hostGame(handlers) {
  const peer = new Peer(newId(), peerOptions())
  let conn = null
  peer.on('open', (id) => handlers.onOpen?.(id))
  peer.on('connection', (c) => {
    if (conn) return c.close() // a third person: the game is full
    conn = c
    wire(c, handlers)
  })
  peer.on('error', (e) => handlers.onError?.(errorText(e)))
  return {
    send: (msg) => conn?.open && conn.send(msg),
    close: () => peer.destroy(),
  }
}

export function joinGame(hostId, handlers) {
  const peer = new Peer(peerOptions())
  let conn = null
  peer.on('open', () => {
    conn = peer.connect(hostId, { reliable: true })
    wire(conn, handlers)
  })
  peer.on('error', (e) => handlers.onError?.(errorText(e)))
  return {
    send: (msg) => conn?.open && conn.send(msg),
    close: () => peer.destroy(),
  }
}

function wire(c, h) {
  c.on('open', () => h.onConnected?.())
  c.on('data', (msg) => h.onMessage?.(msg))
  c.on('close', () => h.onClosed?.())
}

function errorText(e) {
  if (e.type === 'peer-unavailable') return "That game isn't open any more. Ask your friend for a new link."
  if (e.type === 'network' || e.type === 'server-error') return "Couldn't reach the game server. Check your internet and try again."
  if (e.type === 'browser-incompatible') return 'This browser does not support online games.'
  return `Connection problem (${e.type ?? e.message}).`
}
