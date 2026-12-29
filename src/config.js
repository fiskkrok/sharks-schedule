// The one thing this app is about. Team, sweater number, colours, season and
// schedule are all derived from this id.
export const PLAYER_ID = 8480043; // Timothy Liljegren

const WORKER = 'https://nhl-api-proxy.symc6ztyp5.workers.dev/api';

export const API_BASE =
  import.meta.env?.VITE_API_URL ?? (import.meta.env?.DEV ? '/api' : WORKER);
