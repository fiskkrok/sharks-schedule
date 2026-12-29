import { PLAYER_ID } from '../src/config';
import { createApi } from '../src/lib/api';
import { toCalendar } from '../src/lib/calendar';
import { loadGames } from '../src/lib/loadPlayer';
import { translate } from '../src/lib/translate';
import { readNhl } from './nhl';

const validZone = (timeZone) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
};

/**
 * The feed calendar apps subscribe to. Plain, it has every game this season.
 * With ?before=23&tz=Europe/Stockholm it has only those that start before 23:00.
 * ?lang=sv writes it in Swedish.
 */
export async function calendar(query, api = createApi(readNhl)) {
  const before = query.has('before') ? Number(query.get('before')) : null;
  const timeZone = query.get('tz') ?? 'UTC';
  if (
    before !== null &&
    !(Number.isInteger(before) && before > 6 && before <= 24)
  ) {
    return { status: 400, body: 'before must be a whole hour from 7 to 24' };
  }
  if (!validZone(timeZone)) {
    return {
      status: 400,
      body: 'tz must be a time zone like Europe/Stockholm',
    };
  }

  try {
    const { player, games } = await loadGames(api, PLAYER_ID);
    return {
      body: toCalendar({
        name: `${player.firstName.default} ${player.lastName.default}`,
        games,
        text: translate(query.get('lang')),
        before,
        timeZone,
      }),
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    };
  } catch {
    // An error, not an empty calendar: apps then keep the copy they have.
    return { status: 503, body: 'The NHL is not answering, try again later' };
  }
}
