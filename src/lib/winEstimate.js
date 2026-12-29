// Logistic model on goal difference per game plus home ice. Fitted on the
// 1,145 games of 2025-26 where both teams had played at least ten, then checked
// on 456 games of 2026-27 it had not seen: 57% right, against 50% for always
// picking the home team. Hockey is random; treat it as a rough estimate.
const HOME_ICE = 0.083;
const GOAL_DIFFERENCE = 0.484;
const SHRINK_GAMES = 20; // pulls early-season numbers towards average

const strength = ({ goalDifferential, gamesPlayed }) =>
  goalDifferential / (gamesPlayed + SHRINK_GAMES);

/** Chance (0-1) that `us` wins, or null without standings for both teams. */
export function winEstimate({ us, them, home, neutral = false }) {
  if (!us?.gamesPlayed || !them?.gamesPlayed) return null;
  const ice = neutral ? 0 : home ? HOME_ICE : -HOME_ICE;
  const edge = ice + GOAL_DIFFERENCE * (strength(us) - strength(them));
  return 1 / (1 + Math.exp(-edge));
}
