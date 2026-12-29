import { hourOf } from '../src/lib/format';
import { translate } from '../src/lib/translate';

const HOUR = 60 * 60;
const TTL = {
  lineup: 2 * HOUR,
  points: HOUR,
  final: 12 * HOUR,
  team: 72 * HOUR,
};
const GAME_ALERTS = ['lineup', 'points', 'final'];

export const ALERTS = [...GAME_ALERTS, 'team'];

/** Between 23 and 7 where they are, if they asked to be left alone then. */
const isAsleep = ({ quiet, timeZone }, now) => {
  const hour = hourOf(new Date(now), timeZone);
  return quiet && (hour >= 23 || hour < 7);
};

export function write(event, { language, timeZone }) {
  const text = translate(language, timeZone);
  return {
    url: '/',
    ttl: TTL[event.type],
    ...text.alert[event.type](event, text),
  };
}

const morning = (event, subscriber) => {
  const { language, timeZone, alerts } = subscriber;
  const text = translate(language, timeZone);
  return {
    url: '/',
    ttl: 6 * HOUR,
    // Without the score for anyone who turned results off.
    ...text.alert.morning(event, text, alerts.final),
  };
};

/**
 * Decides who gets what now. What happens in a game at night is held back and
 * becomes one message in the morning.
 */
export function plan(events, subscribers, now) {
  const messages = [];
  const changed = [];

  for (const subscriber of subscribers) {
    const held = { ...subscriber.held };
    const wants = (type) => subscriber.alerts[type];
    const send = (message) => messages.push({ to: subscriber.id, message });
    const asleep = isAsleep(subscriber, now);

    for (const event of events) {
      if (!asleep) {
        if (wants(event.type)) send(write(event, subscriber));
      } else if (event.type === 'final' && GAME_ALERTS.some(wants)) {
        held.final = event;
      } else if (event.type === 'team' && wants('team')) {
        held.team = event;
      }
    }
    if (!asleep) {
      if (held.final) send(morning(held.final, subscriber));
      if (held.team) send(write(held.team, subscriber));
      delete held.final;
      delete held.team;
    }
    if (JSON.stringify(held) !== JSON.stringify(subscriber.held ?? {})) {
      changed.push({ ...subscriber, held });
    }
  }
  return { messages, changed };
}
