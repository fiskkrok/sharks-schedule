import { startsBefore } from './format';

const GAME_MS = 2.75 * 60 * 60 * 1000;

const stamp = (date) =>
  date.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');

const escape = (text) =>
  text.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');

// Lines may be at most 75 bytes; longer ones continue after CRLF and a space.
function fold(line) {
  const parts = [''];
  let bytes = 0;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (bytes + size > 74) {
      parts.push('');
      bytes = 0;
    }
    parts[parts.length - 1] += char;
    bytes += size;
  }
  return parts.join('\r\n ');
}

function when(game) {
  if (!game.timeKnown) {
    return [`DTSTART;VALUE=DATE:${game.date.replaceAll('-', '')}`];
  }
  const start = new Date(game.start);
  return [
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + GAME_MS))}`,
  ];
}

function event(game, now) {
  const off = game.state === 'postponed' || game.state === 'cancelled';
  const versus = game.home || game.neutral ? 'vs' : 'at';
  const title = `${game.us.name} ${versus} ${game.them.name}`;
  const label = game.state === 'postponed' ? 'Postponed' : 'Cancelled';
  return [
    'BEGIN:VEVENT',
    `UID:${game.id}@liljegren-schedule`,
    `DTSTAMP:${stamp(now)}`,
    ...when(game),
    // No scores: a calendar shouldn't give away a game you plan to watch later.
    `SUMMARY:${escape(off ? `${label}: ${title}` : title)}`,
    ...(game.venue ? [`LOCATION:${escape(game.venue)}`] : []),
    ...(game.page ? [`URL:${game.page}`] : []),
    `STATUS:${off ? 'CANCELLED' : 'CONFIRMED'}`,
    'TRANSP:TRANSPARENT', // shows up without marking you as busy
    'END:VEVENT',
  ];
}

/** An iCalendar feed of his games. `before` keeps only the early ones. */
export function toCalendar({
  name,
  games,
  before,
  timeZone,
  now = new Date(),
}) {
  const wanted = before
    ? games.filter(
        (game) => game.timeKnown && startsBefore(game.start, before, timeZone)
      )
    : games;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//liljegren-schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `NAME:${escape(name)}`,
    `X-WR-CALNAME:${escape(name)}`,
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
    'X-PUBLISHED-TTL:PT6H',
    ...wanted.flatMap((game) => event(game, now)),
    'END:VCALENDAR',
  ]
    .map((line) => `${fold(line)}\r\n`)
    .join('');
}
