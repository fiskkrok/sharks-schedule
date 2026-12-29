import { app } from '@azure/functions';
import { calendar } from './calendar';
import { nhl } from './nhl';

app.http('calendar', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'calendar.ics',
  handler: (request) => calendar(request.query),
});

app.http('nhl', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'nhl/{*path}',
  handler: (request) => nhl(request.params.path),
});
