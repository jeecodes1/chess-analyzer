// A "position key" is the part of a FEN string that describes the position
// itself: piece placement, side to move, castling rights and en-passant square.
// We drop the last two FEN fields (move counters) so that the same position
// reached by different move orders gets the same key. This is how we recognise
// transpositions into known theory.
export function positionKey(chess) {
  return chess.fen().split(' ').slice(0, 4).join(' ')
}
