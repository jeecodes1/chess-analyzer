// Themes. A page theme is a set of colours for the website; the actual values
// live in index.css under [data-theme="..."]. A board theme is the two square
// colours of the chess board.
export const PAGE_THEMES = {
  study: 'Blunder Away',
  'study-dark': 'Blunder Away, dark',
  recap: 'Year in review',
  light: 'Light',
  dark: 'Dark',
  midnight: 'Midnight blue',
  wood: 'Wood',
  forest: 'Forest',
  charcoal: 'Charcoal',
  neon: 'Neon & black',
  cyberpunk: 'Cyberpunk',
}

// Picking one of these page themes also switches the board to its partner.
export const MATCHING_BOARD = { study: 'lamp', 'study-dark': 'lamp', charcoal: 'charcoal', neon: 'neon', cyberpunk: 'cyber' }

export const BOARD_THEMES = {
  lamp: { name: 'Plum', light: '#ece8f3', dark: '#9384b3' },
  brown: { name: 'Brown', light: '#f0d9b5', dark: '#b58863' },
  blue: { name: 'Blue', light: '#dee3e6', dark: '#8ca2ad' },
  green: { name: 'Green', light: '#ffffdd', dark: '#86a666' },
  grey: { name: 'Grey', light: '#d9d9d9', dark: '#a6a6a6' },
  purple: { name: 'Purple', light: '#e9e1f5', dark: '#9b7fbf' },
  coral: { name: 'Coral', light: '#f5e1d7', dark: '#d97a5c' },
  night: { name: 'Night', light: '#8d9aa8', dark: '#4a5866' },
  // Dark boards. "pieces" picks a piece style in App.css, so the black
  // pieces stay visible on dark squares.
  charcoal: { name: 'Charcoal', light: '#36383b', dark: '#1d1e20', pieces: 'outline' },
  neon: { name: 'Neon', light: '#10202a', dark: '#04070c', pieces: 'neon' },
  cyber: { name: 'Cyberpunk', light: '#2a1f4a', dark: '#120b26', pieces: 'cyber' },
}

// A tiny 8x8 checkerboard picture, used as the board's background.
export function boardImage({ light, dark }) {
  let squares = ''
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) if ((r + f) % 2 === 1) squares += `<rect x="${f}" y="${r}" width="1" height="1"/>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="${light}"/><g fill="${dark}">${squares}</g></svg>`
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`
}

export function applyPageTheme(theme) {
  document.documentElement.dataset.theme = theme in PAGE_THEMES ? theme : 'study'
}
