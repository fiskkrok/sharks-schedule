import { app } from '@azure/functions';
import { ROUTES } from './routes';

for (const [route, handler] of Object.entries(ROUTES)) {
  app.http(route.replace(/\W.*/, ''), {
    methods: ['GET'],
    authLevel: 'anonymous',
    route,
    handler: ({ query, params }) => handler({ query, params }),
  });
}
