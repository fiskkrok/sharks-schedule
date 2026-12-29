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

- `/api/nhl/*` forwards the handful of NHL requests the app needs. The NHL
  limits how often it may be asked, so answers are kept in memory, and the last
  good one is used when it says no.
- `/api/calendar.ics` is the calendar feed. Add `?before=23&tz=Europe/Stockholm`
  for only the games that start before 23:00 there, and `lang=sv` for Swedish.

- `/api/news` collects NHL.com articles and clips tagged with him and public
  Bluesky posts. Google News and Bing don't allow their feeds on websites, and X
  charges per post, so the app only links to a search there.

In development, Vite runs the same code (`tools/localApi.js`).

`npm run build:api` bundles it, with the code it shares with the app, into
`build/api`. The NHL API is undocumented and can change without notice.

## Alerts

`alerts/` is a small Cloudflare worker that looks at the NHL once a minute and
sends notifications: in the lineup or not, goals and assists, results and a new
team. It has its own storage for subscribers, makes its own sender keys and fits
in Cloudflare's free plan. It also counts blocked shots per player (`/blocks`), reading each boxscore once
and saving the result, since the NHL's season totals leave them out. `/health`
says when the NHL last answered. The app hides alerts for as long as the worker doesn't
answer.

To set it up once:

1. In Cloudflare, create an API token from the template "Edit Cloudflare
   Workers", on the account that has the `symc6ztyp5.workers.dev` address.
2. In this repository, add it as an Actions secret named `CLOUDFLARE_API_TOKEN`.

After that `.github/workflows/alerts.yml` deploys it on every change on `main`.
It can also be started by hand under Actions. On another account, change
`ALERTS_URL` in `src/config.js`. On another domain, change `SITE` in
`alerts/index.js`.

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
| `api/`                     | The proxy, calendar feed, blocked shots and news      |
| `alerts/`                  | The worker that sends alerts                          |
| `src/lib/text/`            | Every text, one file per language                     |
| `tools/homeScreen.js`      | Icons and manifest per team, made at build time       |
| `src/sw.js`                | Service worker, so the app opens offline              |

The app is in English and Swedish and follows the phone's language. A test fails
if a text exists in only one of them.

A new or renamed team gets a neutral grey theme until it is added to
`teams.js`.
