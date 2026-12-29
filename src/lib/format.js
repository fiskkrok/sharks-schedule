/** The local hour a game starts, 0-23. */
export const hourOf = (iso, timeZone) =>
  Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(iso))
  );

/** Starts in the day or evening, before `hour`. After midnight is late. */
export function startsBefore(iso, hour, timeZone) {
  const start = hourOf(iso, timeZone);
  return start >= 6 && start < hour;
}

export const signed = (n) =>
  n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : String(n ?? '–');

export const minutes = (toi) => {
  const [m, s] = toi.split(':').map(Number);
  return m + s / 60;
};

export const clock = (mins) => {
  const total = Math.round(mins * 60);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

/** Swedish writes days and months in lower case, except first in a line. */
export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const dayNumber = (date, timeZone) => {
  const [day, month, year] = new Intl.DateTimeFormat('en-GB', { timeZone })
    .format(date)
    .split('/')
    .map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
};

/** Dates, times and numbers the way `text`'s language writes them. */
export function createFormat(text, timeZone) {
  const dates = (options) => {
    const format = new Intl.DateTimeFormat(text.locale, {
      timeZone,
      ...options,
    });
    return (iso) => format.format(new Date(iso));
  };
  // h23 so midnight reads 00:00, not 24:00.
  const time = dates({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const shortDay = dates({ weekday: 'short', day: 'numeric', month: 'short' });
  const day = (iso) => shortDay(iso).replace(/[,.]/g, '');
  const month = dates({ month: 'long', year: 'numeric' });
  const dayAndMonth = dates({ day: 'numeric', month: 'short' });
  const fullDate = dates({ day: 'numeric', month: 'short', year: 'numeric' });
  /** "26 Dec", with the year once it is a while ago. */
  const date = (iso, now = new Date()) =>
    (now - new Date(iso) < 300 * 86_400_000 ? dayAndMonth : fullDate)(
      iso
    ).replace('.', '');
  const weekday = dates({ weekday: 'long' });

  /**
   * How you'd say it out loud. NHL evenings land after midnight in Europe,
   * where "Thursday 01:00" is easy to read a day wrong, so those say
   * "Overnight to Thursday" instead.
   */
  const spokenDay = (iso, now = new Date()) => {
    const days = dayNumber(new Date(iso), timeZone) - dayNumber(now, timeZone);
    const hour = hourOf(iso, timeZone);
    if (hour < 6) {
      if (days === 0 || (days === 1 && hourOf(now, timeZone) >= 6)) {
        return text.lateTonight;
      }
      return text.overnightTo(days < 7 ? weekday(iso) : day(iso));
    }
    if (days === 0) return hour >= 17 ? text.tonight : text.today;
    if (days === 1) return text.tomorrow;
    return capital(days < 7 ? weekday(iso) : day(iso));
  };

  const countdown = (iso, now = new Date()) => {
    const left = Math.round((new Date(iso) - now) / 60_000);
    if (left < 1) return text.startingNow;
    if (left < 60) return text.inMinutes(left);
    const hours = Math.floor(left / 60);
    if (hours < 24) return text.inHours(hours, left % 60);
    return text.inDays(Math.floor(hours / 24), hours % 24);
  };

  const number = (value, decimals = 0) =>
    new Intl.NumberFormat(text.locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);

  const percent = (share, decimals = 0) =>
    new Intl.NumberFormat(text.locale, {
      style: 'percent',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(share);

  return { time, day, date, month, spokenDay, countdown, number, percent };
}
