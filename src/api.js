import { API_BASE } from './config';
import { createApi } from './lib/api';

export const api = createApi(API_BASE);

const getJson = async (path) => {
  const response = await fetch(path, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.json();
};

/** What this site adds to the NHL's data. See api/. */
export const site = {
  news: (language) => getJson(`/api/news?lang=${language}`),
  blocks: (team) => getJson(`/api/blocks/${team}`),
};
