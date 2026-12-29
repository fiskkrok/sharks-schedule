const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const ordinal = (n) => {
  const suffix =
    n % 100 >= 11 && n % 100 <= 13
      ? 'th'
      : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th');
  return `${n}${suffix}`;
};

const versus = ({ home, neutral }) => (home || neutral ? 'vs' : 'at');

export default {
  code: 'en',
  locale: 'en-GB',
  switchTo: { code: 'sv', label: 'Svenska' },

  tabs: { games: 'Games', season: 'Season', career: 'Career' },
  sections: 'Sections',
  loading: 'Loading games…',
  retry: 'Try again',
  close: 'Close',
  numberLabel: (n) => `Number ${n}`,
  modeLabel: { dark: 'Switch to dark mode', light: 'Switch to light mode' },
  failedTitle: "The schedule didn't load",
  failedBody: "The NHL's stats service isn't answering right now.",
  notRefreshed: "Couldn't refresh, so this is the last saved schedule.",
  noTeam: 'Not with an NHL team right now',
  noTeamBody: (name) =>
    `${name}'s games and season stats show up here when he is with an NHL team. Everything so far is under Career.`,

  // Days and countdowns
  tonight: 'Tonight',
  lateTonight: 'Tonight',
  today: 'Today',
  tomorrow: 'Tomorrow',
  overnightTo: (day) => `Overnight to ${day}`,
  startingNow: 'Starting now',
  inMinutes: (m) => `In ${m} min`,
  inHours: (h, m) => `In ${h} h ${m} min`,
  inDays: (d, h) => `In ${count(d, 'day')}${h ? ` ${h} h` : ''}`,

  // One game
  opponent: (game) =>
    `${versus(game)} ${game.them.place} ${game.them.name}`.replace('  ', ' '),
  opponentLine: (game) =>
    `${versus(game)} ${game.them.place} ${game.them.name}`.replace('  ', ' '),
  opponentShort: (game) => `${versus(game)} ${game.them.name}`,
  matchup: (game) => `${game.us.name} ${versus(game)} ${game.them.name}`,
  points: ({ goals = 0, assists = 0 }) =>
    [goals && count(goals, 'goal'), assists && count(assists, 'assist')]
      .filter(Boolean)
      .join(', ') || 'No points',
  onIce: (toi) => `${toi} on the ice`,
  shots: (n) => count(n, 'shot'),
  hits: (n) => count(n, 'hit'),
  blocks: (n) => count(n, 'block'),
  didNotPlay: 'Did not play',
  heDidNotPlay: (name) => `${name} did not play`,
  statsPending: 'Stats not in yet',
  hisStatsPending: (name) => `${name}'s stats aren't in yet`,
  notInLineup: (name) => `${name} isn't in the lineup tonight.`,
  result: { win: 'Win', loss: 'Loss', otLoss: 'OT loss' },
  resultLong: { win: 'Win', loss: 'Loss', otLoss: 'Overtime loss' },
  ending: { OT: ' in overtime', SO: ' after a shootout' },
  lastGame: (result) => `Last game: ${result.toLowerCase()}`,
  postponed: 'Postponed',
  cancelled: 'Cancelled',
  preseason: 'Preseason',
  playoffs: 'Playoffs',
  overnight: 'Overnight',
  forTeam: (team) => `For ${team}. `,
  timeUnknown: 'time not set',
  timeUnknownShort: 'TBD',

  // Live
  live: 'Live',
  period: (n) => `${ordinal(n)} period`,
  overtime: (n) => (n > 1 ? `Overtime ${n}` : 'Overtime'),
  shootout: 'Shootout',
  intermission: (period) => `${period} intermission`,

  // Next game and lists
  noneScheduled: 'No games scheduled',
  noneScheduledBody:
    'New games show up here as soon as the NHL publishes them.',
  winChance: (percent) => `Win chance about ${percent}`,
  comingUp: 'Coming up',
  noneAhead: 'Nothing on the schedule right now.',
  noneEarly: (hour) => `No games before ${hour}:00 on the schedule.`,
  onlyEarly: (hour) => `Only games before ${hour}:00`,
  outOf: (n, total) => `(${n} of ${total})`,
  results: 'Results',
  noResults: 'No games played yet this season.',
  showAll: (n) => `Show all ${n} games`,
  showFewer: (n) => `Show the ${n} nearest`,
  timeZone: (zone) => `Times are in your time zone, ${zone}.`,

  // Game details
  venue: 'Where',
  record: (team) => `${team} record`,
  goalDifference: (team) => `${team} goal difference`,
  winChanceLabel: 'Win chance',
  about: (percent) => `About ${percent}`,
  tv: 'North American TV',
  winChanceNote:
    'The win chance is a rough estimate from season goal difference and home ice.',
  loadingBoxscore: 'Loading the boxscore…',
  boxscoreFailed:
    "The boxscore didn't load. Close this and open the game again to retry.",
  hisGame: (name) => `${name}'s game`,
  highlights: 'Watch the highlights on NHL.com',
  gamePage: 'Game page on NHL.com',
  stat: {
    toi: 'Ice time',
    shifts: 'Shifts',
    goals: 'Goals',
    assists: 'Assists',
    points: 'Points',
    plusMinus: 'Plus/minus',
    shots: 'Shots',
    hits: 'Hits',
    blocked: 'Blocked shots',
    takeaways: 'Takeaways',
    giveaways: 'Giveaways',
    pim: 'Penalty minutes',
    pimShort: 'Penalty min',
  },

  // Season
  regularSeason: (season) => `${season} regular season`,
  notPlayedYet: (name) =>
    `${name} hasn't played an NHL game this season yet. Earlier seasons are under Career.`,
  playedOf: (n, total) => `Played ${n} of ${total} games.`,
  iceTimeTitle: 'Ice time per game',
  onAverage: 'on average',
  tapAGame: 'Tap a game for its details',
  averageLabel: (toi) => `Average ${toi}`,
  chartNote:
    'Dots mark games with a point. A gap is a game he missed. The dashed line is his average.',
  among: {
    D: (team) => `Among ${team} defensemen`,
    F: (team) => `Among ${team} forwards`,
  },
  compareBy: 'Compare by',
  loadingTeammates: 'Loading teammates…',
  teammatesFailed: "Teammate stats didn't load. Reload the page to try again.",
  averagePerGame: 'Average per game.',
  seasonTotals: 'Season totals, so players with more games have an edge.',
  trackedTitle: 'Tracked on the ice',
  loadingTracking: 'Loading tracking data…',
  noTracking: 'The NHL has no tracking data for him this season yet.',
  tracked: {
    speed: 'Top skating speed',
    bursts: 'Bursts above 32 km/h',
    shot: 'Hardest shot',
    distance: 'Distance skated this season',
    zone: 'Time in the offensive zone',
  },
  higherThan: {
    D: (share, average) =>
      `Higher than ${share} of NHL defensemen. Average is ${average}.`,
    F: (share, average) =>
      `Higher than ${share} of NHL forwards. Average is ${average}.`,
  },

  // Career
  milestonesTitle: 'Next milestones',
  milestone: {
    gamesPlayed: (n) => `${n} NHL games`,
    points: (n) => `${n} NHL points`,
    assists: (n) => `${n} NHL assists`,
    goals: (n) => `${n} NHL goals`,
  },
  left: {
    gamesPlayed: (n) => `${count(n, 'game')} to go`,
    points: (n) => `${count(n, 'point')} to go`,
    assists: (n) => `${count(n, 'assist')} to go`,
    goals: (n) => `${count(n, 'goal')} to go`,
  },
  nhlGames: (n) => `${n} NHL games`,
  games: (n) => count(n, 'game'),
  drafted: (pick, year, team) =>
    `Drafted ${ordinal(pick)} overall in ${year} by the ${team}.`,
  seasonBySeason: 'Season by season',
  seasonColumn: 'Season',
  columns: {
    GP: 'Games played',
    G: 'Goals',
    A: 'Assists',
    P: 'Points',
    '+/−': 'Plus/minus',
  },
  playoffsSuffix: 'playoffs',
  beforeNhl: 'Sweden, juniors, the AHL and national teams',

  // Calendar
  addToCalendar: 'Add to calendar',
  calendarTitle: 'Add his games to your calendar',
  calendarBody:
    'The calendar keeps itself up to date with new times, playoffs and a new team if he is traded. It never shows scores.',
  whichGames: 'Which games',
  allGames: 'All games',
  apple: 'Apple Calendar',
  google: 'Google Calendar',
  copy: 'Copy the address',
  copied: 'Address copied',
  calendarNote:
    'Google only lets you add it on a computer. For Outlook and others, copy the address and subscribe to it there.',

  // Home screen
  install: 'Put this on your home screen',
  installBody:
    "It opens like an app, and the icon gets his team's colours. If he is traded, add it again for a new icon.",
  installSteps: [
    'Tap ··· in Safari, then Share. On older iPhones, tap Share right away.',
    'Scroll down and tap Add to Home Screen.',
    'Tap Add.',
  ],
};
