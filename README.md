# TOONHUB — Chess Puzzles

Aaron Li's personal chess puzzle page. Pick a difficulty, find the winning line, and keep going — every new puzzle is loaded live from Lichess.

## About

Aaron Li is 11 years old, was born in Hong Kong, and likes chess and Brawl Stars.

## What it does

- Loads a fresh, random puzzle from Lichess each time you press **New puzzle** or **Next puzzle**, so the puzzles are endless.
- Offers five difficulty levels: **Beginner**, **Easy**, **Medium**, **Hard**, and **Expert**.
- Shows each puzzle's actual Lichess rating, side to move, and themes.
- Provides an interactive board built with `react-chessboard` and validated with `chess.js`.
- Automatically plays the opponent's replies when you find the right move.
- Snaps wrong moves back so you can try again, and includes a **Hint** button that highlights the next piece to move.
- Handles pawn promotion with a promotion picker.
- Tracks how many puzzles you have solved during the current visit.
- Flips the board automatically when the puzzle is Black to move.
- Includes **TOON**, an on-device AI guide that explains the page, the puzzles, and the tech stack.
- Links to Aaron's newest zombie game through a **ZOMBES FURY** text link in the top-right header.
- Adapts to phones, tablets, and wide desktops.

## Puzzle source

Puzzles come from the public [Lichess puzzle API](https://lichess.org/api#tag/Puzzles). The app uses `/api/puzzle/next` with the `difficulty` parameter. Visitors do not need a Lichess account, and the page makes one puzzle request at a time rather than downloading a puzzle bank.

Lichess's difficulty levels are relative to its rating scale for anonymous users. The interface labels the five levels as Beginner, Easy, Medium, Hard, and Expert, while showing each puzzle's own rating.

## Newest game link

The **ZOMBES FURY** text link in the top-right header opens Aaron's newest zombie game. The URL currently uses a temporary Cloudflare tunnel. If the tunnel is restarted, update `ZOMBIE_GAME_URL` in `src/siteInfo.ts`.

## AI guide (TOON)

TOON opens from the **Ask Toon** button in the top-right header, and its chat panel sits in the bottom-right corner. It answers questions about how to play, the difficulty levels, hints, where puzzles come from, the newest game link, and Aaron Li's profile. The guide is local by design: it matches questions against the site knowledge in `src/guide/guideEngine.ts`, so it needs no account, API key, or external AI service. `src/components/GuideWidget.tsx` contains the chat UI.

## Tech stack

- React 19 + TypeScript
- Vite
- Tailwind CSS 4
- `chess.js` for move legality and game state
- `react-chessboard` for the board and pieces
- `lucide-react` for icons
- Lichess public puzzle API

## Run locally

```bash
pnpm install
pnpm dev
```

## Production build

```bash
pnpm build
pnpm preview
```

## Project files

- `src/components/ChessPage.tsx` — page layout, puzzle fetching, board interactions, attempts, hints, and solved state.
- `src/chess/puzzle.ts` — Lichess puzzle API client and puzzle types.
- `src/components/GuideWidget.tsx` — TOON chat panel.
- `src/guide/guideEngine.ts` — site knowledge and intent matching.
- `src/siteInfo.ts` — the newest zombie game link and label.
- `public/favicon.svg` — chess pawn favicon.

## Credits

- Puzzles: [Lichess](https://lichess.org/training)
- Board: [`react-chessboard`](https://www.npmjs.com/package/react-chessboard)
- Chess logic: [`chess.js`](https://www.npmjs.com/package/chess.js)

## Deploy

Pushes to `main` build the app and deploy it to GitHub Pages through the workflow in `.github/workflows/deploy.yml`.

Site URL: https://3020085-bit.github.io/
