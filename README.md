# Blunder Away

A free website that downloads your Lichess or Chess.com games, finds the move
where each game left opening theory, and uses Stockfish (running in your
browser) to tell you how much that move cost.

## Run it on your own computer

1. Install Node.js (LTS) from https://nodejs.org
2. In a terminal, inside this folder:
   ```
   npm install
   npm run dev
   ```
3. Open the address it prints (usually http://localhost:5173).

## How it is organised

| File | What it does |
| --- | --- |
| `src/lib/fetchGames.js` | Downloads games from Lichess / Chess.com, or reads pasted PGN |
| `src/lib/openings.js` | Builds the opening book from `public/openings.tsv` |
| `src/lib/analyze.js` | Finds where each game left theory and judges your move |
| `src/lib/engine.js` | Talks to Stockfish in a background Web Worker |
| `src/lib/explorer.js` | Optional: Lichess opening explorer (needs a free token) |
| `src/lib/stats.js` | Groups deviations and builds the repertoire tree |
| `src/App.jsx` | The main screen |
| `src/components/` | Board, settings form, deviation detail, repertoire tree |
| `.github/workflows/deploy.yml` | Publishes the site to GitHub Pages on every push |

## Admin panel

People listed in the `admins` collection of the Firebase database see an
**Admin** page in the menu. Who may read or change what is decided by
`firestore.rules`, which Firebase enforces.

- Add an admin: Firebase console > Firestore > `admins` > Add document, with the
  person's User UID (Authentication > Users) as the document ID.
- Publish changed rules: `npx firebase-tools deploy --only firestore:rules --project chess-analyzer-8e360`
- Test the rules (needs Java 25):
  `npx firebase-tools emulators:exec --project demo-blunder-away --only firestore "node --test tests/rules.test.mjs"`

## Credits

- Opening names: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0)
- Engine: [Stockfish 19 via stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL-3.0)
- Board: [chessground](https://github.com/lichess-org/chessground) (GPL-3.0)
- Move logic: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2)
