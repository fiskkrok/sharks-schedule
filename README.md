# Liljegren schedule

Every game Timothy Liljegren plays, in your local time. The app starts from his
player id and works out the rest: which team he is on, his number, the schedule,
the season and the colours. When he is traded, the app follows within an hour.

## Run it

Needs Node 22.12 or newer.

```sh
npm install
npm run dev      # http://localhost:5173
npm test
npm run lint
npm run build
```

`npm run preview` serves the production build. Build it with
`VITE_API_URL=/api npm run build` first, because the proxy below only accepts
requests from the live site.

## Where the data comes from

All of it is from the NHL's public web API (`api-web.nhle.com`), which browsers
can't call directly because it sends no CORS headers.

- In development, Vite forwards `/api/*` to the NHL (`vite.config.js`).
- In production, a Cloudflare worker does the same. Its address is in
  `src/config.js`; set `VITE_API_URL` at build time to use another one. The
  worker only allows the live site's origin, so Azure's pull request previews
  load but show no data.

The API is undocumented and can change without notice.

## How it fits together

| File                       | Job                                                   |
| -------------------------- | ----------------------------------------------------- |
| `src/config.js`            | The player id. Change it to follow someone else.      |
| `src/lib/loadPlayer.js`    | Fetches everything, starting from the player          |
| `src/lib/season.js`        | Builds his season as one list of games, across trades |
| `src/lib/teams.js`         | Sweater colours for all 32 teams                      |
| `src/lib/theme.js`         | Turns those into a readable light and dark theme      |
| `src/lib/winEstimate.js`   | The win chance, and how it was checked                |
| `src/hooks/useLiveGame.js` | Polls the boxscore while a game is on                 |

A new or renamed team gets a neutral grey theme until it is added to
`teams.js`.
