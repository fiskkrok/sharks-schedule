// en-GB for "Wed 30 Dec" and h23 so midnight reads 00:00. The old app used
// hour12: false, which prints 24:00 in Chrome.
const dateFormat = (options, timeZone) =>
  new Intl.DateTimeFormat('en-GB', { timeZone, ...options });

export const formatTime = (iso, timeZone) =>
  dateFormat(
    { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
    timeZone
  ).format(new Date(iso));

export const formatDay = (iso, timeZone) =>
  dateFormat({ weekday: 'short', day: 'numeric', month: 'short' }, timeZone)
    .format(new Date(iso))
    .replace(',', '');

export const formatMonth = (iso, timeZone) =>
  dateFormat({ month: 'long', year: 'numeric' }, timeZone).format(
    new Date(iso)
  );

const dayNumber = (date, timeZone) => {
  const parts = dateFormat(
    { year: 'numeric', month: 'numeric', day: 'numeric' },
    timeZone
  ).formatToParts(date);
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return Date.UTC(get('year'), get('month') - 1, get('day')) / 86_400_000;
};

const weekday = (date, timeZone) =>
  dateFormat({ weekday: 'long' }, timeZone).format(date);

/**
 * How you'd say it out loud. NHL evenings land after midnight in Europe, where
 * "Thursday 01:00" is easy to read a day wrong, so those say "Overnight to
 * Thursday" instead.
 */
export function spokenDay(iso, now = new Date(), timeZone) {
  const start = new Date(iso);
  const days = dayNumber(start, timeZone) - dayNumber(now, timeZone);
  const hour = Number(formatTime(iso, timeZone).slice(0, 2));
  const nowHour = Number(formatTime(now.toISOString(), timeZone).slice(0, 2));

  if (hour < 6) {
    if (days === 0 || (days === 1 && nowHour >= 6)) return 'Tonight';
    if (days < 7) return `Overnight to ${weekday(start, timeZone)}`;
    return `Overnight to ${formatDay(iso, timeZone)}`;
  }
  if (days === 0) return hour >= 17 ? 'Tonight' : 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 7) return weekday(start, timeZone);
  return formatDay(iso, timeZone);
}

/** Starts in the day or evening, before `hour`. After midnight is late. */
export function startsBefore(iso, hour, timeZone) {
  const start = Number(formatTime(iso, timeZone).slice(0, 2));
  return start >= 6 && start < hour;
}

export function countdown(iso, now = new Date()) {
  const minutes = Math.round((new Date(iso) - now) / 60_000);
  if (minutes < 1) return 'Starting now';
  if (minutes < 60) return `In ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `In ${hours} h ${minutes % 60} min`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return `In ${days} ${days === 1 ? 'day' : 'days'}${rest ? ` ${rest} h` : ''}`;
}

export const signed = (n) =>
  n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : String(n ?? '–');

export const plural = (n, one, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

export const ordinal = (n) => {
  const suffix =
    n % 100 >= 11 && n % 100 <= 13
      ? 'th'
      : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th');
  return `${n}${suffix}`;
};

export const minutes = (toi) => {
  const [m, s] = toi.split(':').map(Number);
  return m + s / 60;
};

export const clock = (mins) => {
  const total = Math.round(mins * 60);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

/** "1 goal, 1 assist" or "No points". */
export function pointsSummary({ goals = 0, assists = 0 }) {
  const parts = [];
  if (goals) parts.push(plural(goals, 'goal'));
  if (assists) parts.push(plural(assists, 'assist'));
  return parts.join(', ') || 'No points';
}
