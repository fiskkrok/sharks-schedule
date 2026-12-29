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

`npm run preview` serves the production build. The calendar feed only runs on
Azure; its logic is covered by the tests.

## Where the data comes from

All of it is from the NHL's public web API (`api-web.nhle.com`), which browsers
can't call directly because it sends no CORS headers. The site has its own small
API in `api/`, hosted as Azure Static Web Apps managed functions:

- `/api/nhl/*` forwards the handful of NHL requests the app needs. In
  development Vite does this instead (`vite.config.js`).
- `/api/calendar.ics` is the calendar feed. Add `?before=23&tz=Europe/Stockholm`
  for only the games that start before 23:00 there, and `lang=sv` for Swedish.

`npm run build:api` bundles it, with the code it shares with the app, into
`build/api`. The NHL API is undocumented and can change without notice.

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
| `src/lib/calendar.js`      | Writes the calendar feed                              |
| `api/`                     | The proxy and the calendar feed                       |
| `src/lib/text/`            | Every text, one file per language                     |
| `tools/homeScreen.js`      | Icons and manifest per team, made at build time       |
| `src/sw.js`                | Service worker, so the app opens offline              |

The app is in English and Swedish and follows the phone's language. A test fails
if a text exists in only one of them.

A new or renamed team gets a neutral grey theme until it is added to
`teams.js`.
