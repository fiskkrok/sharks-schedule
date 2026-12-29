import { PLAYER_ID } from '../src/config';
import { findLine, isLive } from '../src/lib/season';

const MINUTE = 60_000;
const SOON = 75 * MINUTE; // lineups are handed in about an hour before
const IDLE = 30 * MINUTE;
const RECHECK = 5 * MINUTE;
const GIVE_UP = 6 * 60 * MINUTE;
const DRESSED = 20; // more names than this is a squad list, not a lineup

const isFinal = (gameState) => ['OFF', 'FINAL'].includes(gameState);
const isOff = ({ gameScheduleState }) =>
  ['PPD', 'CNCL'].includes(gameScheduleState);

/** The game in the shape the texts expect. */
function describe(play, team) {
  const side = ({ abbrev, commonName, placeName }) => ({
    abbrev,
    name: commonName?.default ?? abbrev,
    place: placeName?.default ?? '',
  });
  const home = play.homeTeam.abbrev === team;
  return {
    id: play.id,
    start: play.startTimeUTC,
    home,
    neutral: Boolean(play.neutralSite),
    us: side(home ? play.homeTeam : play.awayTeam),
    them: side(home ? play.awayTeam : play.homeTeam),
  };
}

/** 'in', 'out', or null while it isn't known yet. */
async function lineup(api, play, home) {
  const rail = await api.rightRail(play.id).catch(() => null);
  const scratches =
    rail?.gameInfo?.[home ? 'homeTeam' : 'awayTeam']?.scratches ?? [];
  if (scratches.some(({ id }) => id === PLAYER_ID)) return 'out';

  const { id: ours } = home ? play.homeTeam : play.awayTeam;
  const spots = (play.rosterSpots ?? []).filter((s) => s.teamId === ours);
  if (spots.length === 0 || spots.length > DRESSED) return null;
  if (spots.some(({ playerId }) => playerId === PLAYER_ID)) return 'in';
  return isLive(play.gameState) || isFinal(play.gameState) ? 'out' : null;
}

/** Goals he scored or set up. Shootout goals don't count as either. */
const hisGoals = (play, home) =>
  (play.plays ?? [])
    .filter((p) => p.typeDescKey === 'goal')
    .filter((p) => p.periodDescriptor.periodType !== 'SO')
    .map(({ eventId, details, periodDescriptor, timeInPeriod }) => {
      const { scoringPlayerId, assist1PlayerId, assist2PlayerId } = details;
      const role =
        scoringPlayerId === PLAYER_ID
          ? 'goal'
          : [assist1PlayerId, assist2PlayerId].includes(PLAYER_ID)
            ? 'assist'
            : null;
      const score = [details.homeScore, details.awayScore];
      return {
        key: `${eventId}:${role}`,
        role,
        score: home ? score : score.reverse(),
        period: periodDescriptor,
        time: timeInPeriod,
      };
    })
    .filter(({ role }) => role);

async function followGame(api, state, now) {
  const events = [];
  const { game } = state;
  const play = await api.playByPlay(game.id);
  const info = describe(play, game.team);
  const started = isLive(play.gameState) || isFinal(play.gameState);

  const stop = () => {
    state.done = game.id;
    state.checkAt = now + IDLE;
    delete state.game;
    return events;
  };
  if (isOff(play)) return stop();

  if (!game.lineup) {
    game.lineup = await lineup(api, play, info.home);
    if (game.lineup) {
      const playing = game.lineup === 'in';
      events.push({ type: 'lineup', playing, game: info });
    }
  }

  const goals = hisGoals(play, info.home);
  // Someone who just turned alerts on shouldn't get the whole game at once.
  game.seen ??= started ? goals.map(({ key }) => key) : [];
  for (const goal of goals) {
    if (game.seen.includes(goal.key)) continue;
    game.seen.push(goal.key);
    events.push({ type: 'points', ...goal, game: info });
  }

  if (isFinal(play.gameState)) {
    const box = await api.boxscore(game.id);
    const score = [box.homeTeam.score, box.awayTeam.score];
    events.push({
      type: 'final',
      game: info,
      score: info.home ? score : score.reverse(),
      ending: box.gameOutcome?.lastPeriodType ?? 'REG',
      line: findLine(box, PLAYER_ID),
    });
    return stop();
  }
  if (now - new Date(info.start) > GIVE_UP) return stop();
  return events;
}

/** Notices a new team, and picks up the next game when it gets close. */
async function lookAhead(api, state, now) {
  const player = await api.player(PLAYER_ID);
  const team = player.currentTeamAbbrev ?? null;
  const events = [];

  if (state.team === undefined) {
    state.team = team;
  } else if (team !== state.team) {
    // One odd answer isn't a trade: it has to say the same thing twice.
    if (state.maybeTeam !== String(team)) {
      state.maybeTeam = String(team);
      state.checkAt = now + RECHECK;
      return events;
    }
    state.team = team;
    events.push({ type: 'team', name: player.fullTeamName?.default ?? null });
  }
  delete state.maybeTeam;
  state.checkAt = now + IDLE;
  if (!team) return events;

  const { games } = await api.schedule(team);
  const next = games.find(
    (game) =>
      game.id !== state.done &&
      !isFinal(game.gameState) &&
      !isOff(game) &&
      now - new Date(game.startTimeUTC) < GIVE_UP
  );
  if (!next) return events;
  const wait = new Date(next.startTimeUTC) - SOON;
  if (wait > now) state.checkAt = Math.min(state.checkAt, wait);
  else state.game = { id: next.id, team };
  return events;
}

/**
 * One look at the NHL, once a minute. Takes what was known, returns what is
 * known now and what happened in between.
 */
export async function look(api, before, now) {
  const state = structuredClone(before ?? {});
  if (state.game) {
    return { events: await followGame(api, state, now), state };
  }
  if (now < (state.checkAt ?? 0)) return { events: [], state };
  return { events: await lookAhead(api, state, now), state };
}
