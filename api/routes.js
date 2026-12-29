import { blocks } from './blocks';
import { calendar } from './calendar';
import { news } from './news';
import { nhl } from './nhl';

/** Everything under /api, for Azure and for the development server alike. */
export const ROUTES = {
  'calendar.ics': ({ query }) => calendar(query),
  news: ({ query }) => news(query),
  'blocks/{team}': ({ params }) => blocks(params.team),
  'nhl/{*path}': ({ params }) => nhl(params.path),
};

/** Answers a path the way Azure's router would. Used outside Azure. */
export function answer(path, query) {
  for (const [route, handler] of Object.entries(ROUTES)) {
    const [base, parameter] = route.split('/');
    const name = parameter?.replace(/[{*}]/g, '');
    if (!parameter && path === base) return handler({ query, params: {} });
    if (parameter && path.startsWith(`${base}/`)) {
      const params = { [name]: path.slice(base.length + 1) };
      return handler({ query, params });
    }
  }
  return { status: 404, jsonBody: { error: 'Not found' } };
}
