export const NHL = 'https://api-web.nhle.com/v1';

const SHORT = 30;
const NORMAL = 300;

// Only what the app asks for, so this can't be used as an open proxy.
const ALLOWED = [
  [/^gamecenter\/\d{10}\/boxscore$/, SHORT],
  [/^player\/\d{7}\/landing$/, NORMAL],
  [/^player\/\d{7}\/game-log\/\d{8}\/[23]$/, NORMAL],
  [/^club-schedule-season\/[A-Z]{3}\/(now|\d{8})$/, NORMAL],
  [/^club-stats\/[A-Z]{3}\/\d{8}\/2$/, NORMAL],
  [/^edge\/skater-detail\/\d{7}\/\d{8}\/2$/, NORMAL],
  [/^standings\/now$/, NORMAL],
];

/** Forward one request to the NHL, which sends no CORS headers itself. */
export async function nhl(path) {
  const rule = ALLOWED.find(([pattern]) => pattern.test(path ?? ''));
  if (!rule) return { status: 404, jsonBody: { error: 'Unknown path' } };

  try {
    const response = await fetch(`${NHL}/${path}`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      return {
        status: response.status === 404 ? 404 : 502,
        jsonBody: { error: `The NHL answered ${response.status}` },
      };
    }
    return {
      body: await response.text(),
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${rule[1]}`,
      },
    };
  } catch {
    return { status: 504, jsonBody: { error: 'The NHL did not answer' } };
  }
}
