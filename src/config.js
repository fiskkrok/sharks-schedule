// The one thing this app is about. Team, sweater number, colours, season and
// schedule are all derived from this id.
export const PLAYER_ID = 8480043; // Timothy Liljegren

// The proxy in api/, on this same site.
export const API_BASE = '/api/nhl';

// The worker in alerts/. It sends alerts and counts blocked shots. Without an
// answer from it the app hides alerts.
export const ALERTS_URL =
  import.meta.env?.VITE_ALERTS_URL ??
  'https://liljegren-alerts.symc6ztyp5.workers.dev';

// "Early" games start before this hour, local time.
export const LATEST_START = 23;
