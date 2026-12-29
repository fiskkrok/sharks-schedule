const count = (n, one, many = one) => `${n} ${n === 1 ? one : many}`;

// Capitals backar, Krakens backar
const genitive = (name) => (/[sxz]$/i.test(name) ? name : `${name}s`);

const side = ({ home, neutral }) =>
  neutral ? 'mot' : home ? 'hemma mot' : 'borta mot';

export default {
  code: 'sv',
  locale: 'sv-SE',
  switchTo: { code: 'en', label: 'English' },

  tabs: { games: 'Matcher', season: 'Säsongen', career: 'Karriären' },
  sections: 'Avdelningar',
  loading: 'Hämtar matcher…',
  retry: 'Försök igen',
  close: 'Stäng',
  numberLabel: (n) => `Nummer ${n}`,
  modeLabel: { dark: 'Byt till mörkt läge', light: 'Byt till ljust läge' },
  failedTitle: 'Spelschemat gick inte att hämta',
  failedBody: 'NHL:s statistiktjänst svarar inte just nu.',
  notRefreshed:
    'Det gick inte att uppdatera, så det här är det senast sparade schemat.',
  noTeam: 'Har inget NHL-lag just nu',
  noTeamBody: (name) =>
    `${genitive(name)} matcher och säsongsstatistik visas här när han har ett NHL-lag. Allt hittills finns under Karriären.`,

  // Days and countdowns
  tonight: 'I kväll',
  lateTonight: 'I natt',
  today: 'I dag',
  tomorrow: 'I morgon',
  overnightTo: (day) => `Natten till ${day}`,
  startingNow: 'Börjar nu',
  inMinutes: (m) => `Om ${m} min`,
  inHours: (h, m) => `Om ${h} tim ${m} min`,
  inDays: (d, h) => `Om ${count(d, 'dag', 'dagar')}${h ? ` och ${h} tim` : ''}`,

  // One game
  opponent: (game) =>
    `${side(game)} ${game.them.place} ${game.them.name}`.replace('  ', ' '),
  opponentLine: (game) =>
    `${side(game)} ${game.them.place} ${game.them.name}`
      .replace('  ', ' ')
      .replace(/^./, (letter) => letter.toUpperCase()),
  // (h) and (b) for home and away, as Swedish fixture lists do
  opponentShort: ({ them, home, neutral }) =>
    neutral ? them.name : `${them.name}\u00a0(${home ? 'h' : 'b'})`,
  matchup: ({ us, them, home, neutral }) =>
    home || neutral ? `${us.name} – ${them.name}` : `${them.name} – ${us.name}`,
  points: ({ goals = 0, assists = 0 }) =>
    [goals && count(goals, 'mål'), assists && count(assists, 'assist')]
      .filter(Boolean)
      .join(', ') || 'Inga poäng',
  onIce: (toi) => `${toi} på isen`,
  shots: (n) => count(n, 'skott'),
  hits: (n) => count(n, 'tackling', 'tacklingar'),
  blocks: (n) => count(n, 'blockerat skott', 'blockerade skott'),
  didNotPlay: 'Spelade inte',
  heDidNotPlay: (name) => `${name} spelade inte`,
  statsPending: 'Statistik saknas än',
  hisStatsPending: (name) => `${genitive(name)} statistik har inte kommit än`,
  notInLineup: (name) => `${name} är inte med i laguppställningen.`,
  result: { win: 'Vinst', loss: 'Förlust', otLoss: 'OT-förlust' },
  resultLong: {
    win: 'Vinst',
    loss: 'Förlust',
    otLoss: 'Förlust efter förlängning',
  },
  ending: { OT: ' efter förlängning', SO: ' efter straffar' },
  lastGame: (result) => `Senaste matchen: ${result.toLowerCase()}`,
  postponed: 'Uppskjuten',
  cancelled: 'Inställd',
  preseason: 'Försäsong',
  playoffs: 'Slutspel',
  overnight: 'Nattmatch',
  forTeam: (team) => `För ${team}. `,
  timeUnknown: 'tid ej satt',
  timeUnknownShort: '–',

  // Live
  live: 'Live',
  period: (n) => `${n}:${n < 3 ? 'a' : 'e'} perioden`,
  overtime: (n) => (n > 1 ? `förlängning ${n}` : 'förlängning'),
  shootout: 'straffar',
  intermission: (period) => `paus efter ${period}`,

  // Next game and lists
  noneScheduled: 'Inga matcher inplanerade',
  noneScheduledBody: 'Nya matcher visas här så fort NHL har släppt dem.',
  winChance: (percent) => `Vinstchans ca ${percent}`,
  comingUp: 'Kommande',
  noneAhead: 'Inga matcher på schemat just nu.',
  noneEarly: (hour) => `Inga matcher före ${hour}:00 på schemat.`,
  onlyEarly: (hour) => `Bara matcher före ${hour}:00`,
  outOf: (n, total) => `(${n} av ${total})`,
  results: 'Resultat',
  noResults: 'Inga spelade matcher den här säsongen än.',
  showAll: (n) => `Visa alla ${n} matcher`,
  showFewer: (n) => `Visa bara de ${n} närmaste`,
  timeZone: (zone) => `Tiderna visas i din tidszon, ${zone}.`,

  // Game details
  venue: 'Arena',
  record: (team) => `${genitive(team)} facit`,
  goalDifference: (team) => `${genitive(team)} målskillnad`,
  winChanceLabel: 'Vinstchans',
  about: (percent) => `Ca ${percent}`,
  tv: 'TV i Nordamerika',
  winChanceNote:
    'Vinstchansen är en grov uppskattning utifrån säsongens målskillnad och hemmaplan.',
  loadingBoxscore: 'Hämtar matchstatistiken…',
  boxscoreFailed:
    'Matchstatistiken gick inte att hämta. Stäng och öppna matchen igen för att försöka på nytt.',
  hisGame: (name) => `${genitive(name)} match`,
  highlights: 'Se höjdpunkterna på NHL.com',
  gamePage: 'Matchsidan på NHL.com',
  stat: {
    toi: 'Istid',
    shifts: 'Byten',
    goals: 'Mål',
    assists: 'Assist',
    points: 'Poäng',
    plusMinus: 'Plus/minus',
    shots: 'Skott',
    hits: 'Tacklingar',
    blocked: 'Blockerade skott',
    takeaways: 'Puckerövringar',
    giveaways: 'Puckförluster',
    pim: 'Utvisningsminuter',
    pimShort: 'Utvisningsmin',
  },

  // Season
  regularSeason: (season) => `Grundserien ${season}`,
  notPlayedYet: (name) =>
    `${name} har inte spelat någon NHL-match den här säsongen än. Tidigare säsonger finns under Karriären.`,
  playedOf: (n, total) => `Har spelat ${n} av ${total} matcher.`,
  iceTimeTitle: 'Istid per match',
  onAverage: 'i snitt',
  tapAGame: 'Tryck på en match för detaljer',
  averageLabel: (toi) => `Snitt ${toi}`,
  chartNote:
    'Prickar visar matcher med poäng. En lucka är en match han missade. Den streckade linjen är hans snitt.',
  among: {
    D: (team) => `Bland ${genitive(team)} backar`,
    F: (team) => `Bland ${genitive(team)} forwards`,
  },
  compareBy: 'Jämför',
  loadingTeammates: 'Hämtar lagkamrater…',
  teammatesFailed:
    'Lagkamraternas statistik gick inte att hämta. Ladda om sidan för att försöka igen.',
  averagePerGame: 'Snitt per match.',
  seasonTotals:
    'Totalt för säsongen, så spelare med fler matcher har en fördel.',
  trackedTitle: 'Uppmätt på isen',
  loadingTracking: 'Hämtar mätdata…',
  noTracking: 'NHL har inga mätdata för honom den här säsongen än.',
  tracked: {
    speed: 'Högsta fart på skridskorna',
    bursts: 'Rusher över 32 km/h',
    shot: 'Hårdaste skott',
    distance: 'Åkt sträcka den här säsongen',
    zone: 'Tid i anfallszon',
  },
  higherThan: {
    D: (share, average) =>
      `Högre än ${share} av NHL:s backar. Snittet är ${average}.`,
    F: (share, average) =>
      `Högre än ${share} av NHL:s forwards. Snittet är ${average}.`,
  },

  // Career
  milestonesTitle: 'Nästa milstolpar',
  milestone: {
    gamesPlayed: (n) => `${n} NHL-matcher`,
    points: (n) => `${n} NHL-poäng`,
    assists: (n) => `${n} NHL-assist`,
    goals: (n) => `${n} NHL-mål`,
  },
  left: {
    gamesPlayed: (n) => `${count(n, 'match', 'matcher')} kvar`,
    points: (n) => `${n} poäng kvar`,
    assists: (n) => `${n} assist kvar`,
    goals: (n) => `${n} mål kvar`,
  },
  nhlGames: (n) => `${n} NHL-matcher`,
  games: (n) => count(n, 'match', 'matcher'),
  drafted: (pick, year, team) =>
    `Draftad som nummer ${pick} år ${year} av ${team}.`,
  seasonBySeason: 'Säsong för säsong',
  seasonColumn: 'Säsong',
  columns: {
    GP: 'Spelade matcher',
    G: 'Mål',
    A: 'Assist',
    P: 'Poäng',
    '+/−': 'Plus/minus',
  },
  playoffsSuffix: 'slutspel',
  beforeNhl: 'Sverige, juniorlag, AHL och landslag',

  // Calendar
  addToCalendar: 'Lägg till i kalendern',
  calendarTitle: 'Lägg till hans matcher i din kalender',
  calendarBody:
    'Kalendern uppdateras av sig själv med nya tider, slutspel och nytt lag om han byter klubb. Den visar aldrig resultat.',
  whichGames: 'Vilka matcher',
  allGames: 'Alla matcher',
  apple: 'Apple Kalender',
  google: 'Google Kalender',
  copy: 'Kopiera adressen',
  copied: 'Adressen är kopierad',
  calendarNote:
    'Google Kalender går bara att lägga till från en dator. För Outlook och andra kopierar du adressen och prenumererar på den där.',

  // Home screen
  install: 'Lägg appen på hemskärmen',
  installBody:
    'Den öppnas som en app och ikonen får hans lags färger. Om han byter klubb lägger du till den igen för en ny ikon.',
  installSteps: [
    'Tryck på ··· i Safari och sedan på Dela. På äldre iPhone trycker du på Dela direkt.',
    'Scrolla ner och tryck på Lägg till på hemskärmen.',
    'Tryck på Lägg till.',
  ],
};
