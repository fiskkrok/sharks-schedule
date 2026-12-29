import { ALERTS_URL, API_BASE } from './config';
import { createApi, readFrom } from './lib/api';

export const api = createApi(readFrom(API_BASE));

const getJson = async (path) => {
  const response = await fetch(path, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.json();
};

/** What we add to the NHL's data. See api/ and alerts/. */
export const site = {
  news: (language) => getJson(`/api/news?lang=${language}`),
  blocks: () => getJson(`${ALERTS_URL}/blocks`),
};
