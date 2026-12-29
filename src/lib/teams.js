// Home sweater colours for every NHL team.
//   body     the sweater itself, used for the header
//   number   the digits on the back
//   trim     outline around the digits
//   stripes  hem stripes, top to bottom
//   accent   optional: used for UI accents when the body is black or grey
const team = (body, number, trim, stripes, accent = body) => ({
  body,
  number,
  trim,
  stripes,
  accent,
});

const WHITE = '#ffffff';
const BLACK = '#0d0d0d';

export const TEAMS = {
  ANA: team('#f95602', WHITE, BLACK, [BLACK, '#b9975b', BLACK]),
  BOS: team(BLACK, WHITE, '#ffb81c', ['#ffb81c', WHITE, '#ffb81c'], '#ffb81c'),
  BUF: team('#003087', WHITE, '#ffb81c', ['#ffb81c', WHITE, '#ffb81c']),
  CAR: team('#cc0000', WHITE, BLACK, [BLACK, WHITE, BLACK]),
  CBJ: team('#002654', WHITE, '#ce1126', ['#ce1126', WHITE, '#ce1126']),
  CGY: team('#c8102e', WHITE, '#f1be48', ['#f1be48', WHITE, '#f1be48']),
  CHI: team('#cf0a2c', WHITE, BLACK, [BLACK, WHITE, BLACK]),
  COL: team('#6f263d', WHITE, '#236192', ['#236192', '#a2aaad', '#236192']),
  DAL: team('#006847', WHITE, BLACK, [BLACK, WHITE, BLACK]),
  DET: team('#ce1126', WHITE, '#ce1126', [WHITE, '#ce1126', WHITE]),
  EDM: team('#00205b', WHITE, '#ff4c00', ['#ff4c00', WHITE, '#ff4c00']),
  FLA: team('#c8102e', WHITE, '#041e42', ['#041e42', '#b9975b', '#041e42']),
  LAK: team(BLACK, WHITE, '#a2aaad', ['#a2aaad', WHITE, '#a2aaad'], '#6f777b'),
  MIN: team('#154734', '#ddcba4', '#a6192e', ['#a6192e', '#ddcba4', '#a6192e']),
  MTL: team('#af1e2d', WHITE, '#192168', [WHITE, '#192168', WHITE]),
  NJD: team('#ce1126', WHITE, BLACK, [BLACK, WHITE, BLACK]),
  NSH: team('#ffb81c', '#041e42', WHITE, ['#041e42', WHITE, '#041e42']),
  NYI: team('#00539b', WHITE, '#f47d30', ['#f47d30', WHITE, '#f47d30']),
  NYR: team('#0038a8', WHITE, '#ce1126', ['#ce1126', WHITE, '#ce1126']),
  OTT: team(
    BLACK,
    WHITE,
    '#da1a32',
    ['#da1a32', '#b79257', '#da1a32'],
    '#da1a32'
  ),
  PHI: team('#f74902', WHITE, BLACK, [BLACK, WHITE, BLACK]),
  PIT: team(BLACK, WHITE, '#fcb514', ['#fcb514', WHITE, '#fcb514'], '#fcb514'),
  SEA: team(
    '#001628',
    WHITE,
    '#99d9d9',
    ['#99d9d9', '#355464', '#99d9d9'],
    '#2e7f8c'
  ),
  SJS: team('#006d75', WHITE, BLACK, [BLACK, '#ea7200', BLACK]),
  STL: team('#002f87', WHITE, '#fcb514', ['#fcb514', WHITE, '#fcb514']),
  TBL: team('#002868', WHITE, '#002868', [WHITE, '#002868', WHITE]),
  TOR: team('#00205b', WHITE, '#00205b', [WHITE, '#00205b', WHITE]),
  UTA: team(BLACK, WHITE, '#69b3e7', ['#69b3e7', WHITE, '#69b3e7'], '#69b3e7'),
  VAN: team('#00205b', WHITE, '#00843d', ['#00843d', WHITE, '#00843d']),
  VGK: team(
    '#333f42',
    WHITE,
    '#b4975a',
    ['#b4975a', WHITE, '#b4975a'],
    '#b4975a'
  ),
  WPG: team(
    '#041e42',
    WHITE,
    '#ac162c',
    ['#ac162c', WHITE, '#ac162c'],
    '#004c97'
  ),
  WSH: team('#c8102e', WHITE, '#041e42', ['#041e42', WHITE, '#041e42']),
};

// Between NHL teams, or a team added after this list was written.
export const NO_TEAM = team('#3a4048', WHITE, '#3a4048', [
  WHITE,
  '#3a4048',
  WHITE,
]);

export const teamColours = (abbrev) => TEAMS[abbrev] ?? NO_TEAM;

/** Name used in the icon and manifest files made at build time. */
export const assetName = (abbrev) => (TEAMS[abbrev] ? abbrev : 'none');

// The API names teams in season totals but gives no abbreviation there.
const ABBREVIATIONS = {
  'Anaheim Ducks': 'ANA',
  'Boston Bruins': 'BOS',
  'Buffalo Sabres': 'BUF',
  'Calgary Flames': 'CGY',
  'Carolina Hurricanes': 'CAR',
  'Chicago Blackhawks': 'CHI',
  'Colorado Avalanche': 'COL',
  'Columbus Blue Jackets': 'CBJ',
  'Dallas Stars': 'DAL',
  'Detroit Red Wings': 'DET',
  'Edmonton Oilers': 'EDM',
  'Florida Panthers': 'FLA',
  'Los Angeles Kings': 'LAK',
  'Minnesota Wild': 'MIN',
  'Montréal Canadiens': 'MTL',
  'Nashville Predators': 'NSH',
  'New Jersey Devils': 'NJD',
  'New York Islanders': 'NYI',
  'New York Rangers': 'NYR',
  'Ottawa Senators': 'OTT',
  'Philadelphia Flyers': 'PHI',
  'Pittsburgh Penguins': 'PIT',
  'San Jose Sharks': 'SJS',
  'Seattle Kraken': 'SEA',
  'St. Louis Blues': 'STL',
  'Tampa Bay Lightning': 'TBL',
  'Toronto Maple Leafs': 'TOR',
  'Utah Mammoth': 'UTA',
  'Vancouver Canucks': 'VAN',
  'Vegas Golden Knights': 'VGK',
  'Washington Capitals': 'WSH',
  'Winnipeg Jets': 'WPG',
};

export const TEAM_NAMES = Object.keys(ABBREVIATIONS);

export const teamAbbreviation = (name) => ABBREVIATIONS[name] ?? null;
