const NHL = 'https://api-web.nhle.com/v1';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 24 * 60 * MINUTE;
const LONGEST_WAIT = 3 * SECOND;
const MOST_KEPT = 200;

// Only what the app asks for, so this can't be used as an open proxy, and how
// long each answer is good for.
const ALLOWED = [
  [/^gamecenter\/\d{10}\/boxscore$/, 30 * SECOND],
  [/^player\/\d{7}\/landing$/, 5 * MINUTE],
  [/^player\/\d{7}\/game-log\/\d{8}\/[23]$/, 5 * MINUTE],
  [/^club-schedule-season\/[A-Z]{3}\/(now|\d{8})$/, 5 * MINUTE],
  [/^club-stats\/[A-Z]{3}\/\d{8}\/2$/, 15 * MINUTE],
  [/^edge\/skater-detail\/\d{7}\/\d{8}\/2$/, 60 * MINUTE],
  [/^standings\/now$/, 15 * MINUTE],
];
const goodFor = (path) =>
  ALLOWED.find(([pattern]) => pattern.test(path))?.[1] ?? null;

// Shared by everyone this function serves for as long as Azure keeps it warm.
const kept = new Map();
const asking = new Map();
let quietUntil = 0;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Asks the NHL, and waits when it says there have been too many requests. */
async function ask(path) {
  for (let attempt = 0; ; attempt += 1) {
    const wait = quietUntil - Date.now();
    if (wait > LONGEST_WAIT) throw Object.assign(new Error(), { status: 429 });
    if (wait > 0) await sleep(wait);

    const response = await fetch(`${NHL}/${path}`, {
      signal: AbortSignal.timeout(10 * SECOND),
    });
    if (response.ok) return response.text();
    if (response.status === 429) {
      const asked = Number(response.headers.get('Retry-After'));
      quietUntil = Date.now() + (asked || 2 ** attempt) * SECOND;
      if (attempt < 2) continue;
    }
    throw Object.assign(new Error(), { status: response.status });
  }
}

async function refresh(path) {
  const text = await ask(path);
  const isOver = /"gameState":"(OFF|FINAL)"/.test(text.slice(0, 2000));
  const lifetime = path.endsWith('/boxscore') && isOver ? DAY : goodFor(path);
  kept.delete(path);
  kept.set(path, { text, at: Date.now(), until: Date.now() + lifetime });
  if (kept.size > MOST_KEPT) kept.delete(kept.keys().next().value);
  return text;
}

/** The NHL's answer, from memory while it's fresh or if the NHL says no. */
async function read(path) {
  const entry = kept.get(path);
  if (entry && Date.now() < entry.until) return entry.text;
  if (!asking.has(path)) {
    asking.set(
      path,
      refresh(path).finally(() => asking.delete(path))
    );
  }
  try {
    return await asking.get(path);
  } catch (error) {
    if (entry && Date.now() - entry.at < DAY) return entry.text;
    throw error;
  }
}

export const readNhl = async (path) => JSON.parse(await read(path));

/** Forward one request to the NHL, which sends no CORS headers itself. */
export async function nhl(path) {
  const lifetime = goodFor(path ?? '');
  if (!lifetime) return { status: 404, jsonBody: { error: 'Unknown path' } };
  try {
    return {
      body: await read(path),
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${Math.min(lifetime, 5 * MINUTE) / SECOND}`,
      },
    };
  } catch ({ status }) {
    if (status === 404) return { status, jsonBody: { error: 'Not found' } };
    return {
      status: 503,
      jsonBody: { error: `The NHL answered ${status ?? 'nothing'}` },
      headers: { 'Retry-After': '5', 'Cache-Control': 'no-store' },
    };
  }
}

/** For tests. */
export function forget() {
  kept.clear();
  quietUntil = 0;
}
