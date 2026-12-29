import { DurableObject } from 'cloudflare:workers';
import { createApi, readFrom } from '../src/lib/api';
import { TEXTS } from '../src/lib/translate';
import { collect, totals } from './blocks';
import { ALERTS, plan, write } from './messages';
import { createSenderKeys, fromBase64Url, push } from './push';
import { look } from './watch';

const NHL = 'https://api-web.nhle.com/v1';
const SITE =
  /^(https:\/\/white-river-0f01ae503(-\d+\.westeurope)?\.5\.azurestaticapps\.net|http:\/\/localhost:\d+)$/;
// Only real push services, so nobody can point this at another server.
const PUSH_SERVICES =
  /^https:\/\/([\w-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;

const MOST_SUBSCRIBERS = 200;
const PER_MINUTE = 40; // Cloudflare's free plan allows 50 requests a run
const MOST_TRIES = 5;

const hash = async (text) => {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
};

/** What we store about a subscriber, or null if the request makes no sense. */
function check(input, allowLocal) {
  try {
    const { subscription, language, timeZone, alerts, quiet } = input;
    const { endpoint, keys } = subscription;
    const known =
      PUSH_SERVICES.test(endpoint) ||
      (allowLocal && endpoint.startsWith('http://localhost:'));
    if (!known || endpoint.length > 1000) return null;
    if (fromBase64Url(keys.p256dh).length !== 65) return null;
    if (fromBase64Url(keys.auth).length !== 16) return null;
    new Intl.DateTimeFormat('en', { timeZone });
    return {
      subscription: {
        endpoint,
        keys: { p256dh: keys.p256dh, auth: keys.auth },
      },
      language: language in TEXTS ? language : 'en',
      timeZone,
      alerts: Object.fromEntries(
        ALERTS.map((type) => [type, alerts[type] === true])
      ),
      quiet: quiet === true,
    };
  } catch {
    return null;
  }
}

/** Remembers subscribers and what has happened. There is only ever one. */
export class Alerts extends DurableObject {
  get store() {
    return this.ctx.storage;
  }

  async senderKeys() {
    const saved = await this.store.get('senderKeys');
    if (saved) return saved;
    const created = await createSenderKeys();
    await this.store.put('senderKeys', created);
    return created;
  }

  async publicKey() {
    return (await this.senderKeys()).publicKey;
  }

  async subscribe(input) {
    const subscriber = check(input, this.env.LOCAL === 'yes');
    if (!subscriber) return 400;
    const id = `sub:${await hash(subscriber.subscription.endpoint)}`;
    const before = await this.store.get(id);
    if (!before) {
      const all = await this.store.list({ prefix: 'sub:' });
      if (all.size >= MOST_SUBSCRIBERS) return 503;
    }
    await this.store.put(id, { ...subscriber, id, held: before?.held });
    if (!before) {
      await this.queue([
        { to: id, message: write({ type: 'welcome' }, subscriber) },
      ]);
      await this.send();
    }
    return 204;
  }

  async unsubscribe(endpoint) {
    await this.store.delete(`sub:${await hash(String(endpoint))}`);
    return 204;
  }

  async queue(messages) {
    for (const item of messages) {
      await this.store.put(`out:${Date.now()}:${crypto.randomUUID()}`, item);
    }
  }

  async send() {
    const waiting = await this.store.list({
      prefix: 'out:',
      limit: PER_MINUTE,
    });
    if (waiting.size === 0) return;
    const keys = await this.senderKeys();
    await Promise.all(
      [...waiting].map(async ([key, { to, message, tries = 0 }]) => {
        const subscriber = await this.store.get(to);
        const { ttl, ...content } = message;
        const status = subscriber
          ? await push(subscriber.subscription, content, keys, ttl).catch(
              () => 0
            )
          : 410;
        // 404 and 410 mean the browser dropped the subscription.
        if (status === 404 || status === 410) await this.store.delete(to);
        const again = status === 0 || status === 429 || status >= 500;
        if (again && tries + 1 < MOST_TRIES) {
          await this.store.put(key, { to, message, tries: tries + 1 });
        } else {
          await this.store.delete(key);
        }
      })
    );
  }

  async blocks() {
    return totals(await this.store.get('blocks'));
  }

  /** Whether the NHL has been answering, to look at when something is off. */
  async health() {
    return (await this.store.get('health')) ?? {};
  }

  /** Runs one step, keeps what it learned and survives the NHL being down. */
  async step(name, work) {
    const before = await this.store.get(name);
    try {
      const { state, events = [] } = await work(before);
      if (JSON.stringify(state) !== JSON.stringify(before)) {
        await this.store.put(name, state);
      }
      return events;
    } catch (error) {
      console.warn(`${name} will try again in a minute`, error);
      return [];
    }
  }

  async tick() {
    const now = Date.now();
    // Both steps may want the same thing, so ask the NHL once per run.
    const answers = new Map();
    const news = {};
    const fromNhl = readFrom(this.env.NHL ?? NHL);
    const ask = async (path) => {
      const at = new Date(now).toISOString();
      try {
        const answer = await fromNhl(path);
        news.lastAnswer = at;
        return answer;
      } catch (error) {
        news.lastProblem = `${at} ${error.message}`;
        throw error;
      }
    };
    const api = createApi((path) => {
      if (!answers.has(path)) answers.set(path, ask(path));
      return answers.get(path);
    });

    await this.step('blocks', async (before) => ({
      state: await collect(api, before, now),
    }));
    await this.alert(now, (before) => look(api, before, now));
    if (answers.size > 0) {
      await this.store.put('health', { ...(await this.health()), ...news });
    }
  }

  async alert(now, watch) {
    const subscribers = [
      ...(await this.store.list({ prefix: 'sub:' })).values(),
    ];
    if (subscribers.length === 0) {
      // Start afresh for the next subscriber instead of with old news.
      await this.store.delete('watch');
      return;
    }
    const events = await this.step('watch', watch);
    const { messages, changed } = plan(events, subscribers, now);
    for (const subscriber of changed) {
      await this.store.put(subscriber.id, subscriber);
    }
    await this.queue(messages);
    await this.send();
  }
}

const theOne = (env) => env.ALERTS.get(env.ALERTS.idFromName('alerts'));

async function route(request, env) {
  const { pathname } = new URL(request.url);
  const wanted = `${request.method} ${pathname}`;
  if (wanted === 'GET /key') {
    return Response.json({ key: await theOne(env).publicKey() });
  }
  if (wanted === 'GET /health') {
    return Response.json(await theOne(env).health());
  }
  if (wanted === 'GET /blocks') {
    const blocks = await theOne(env).blocks();
    return blocks
      ? Response.json(blocks, {
          headers: { 'Cache-Control': 'public, max-age=300' },
        })
      : new Response(null, { status: 404 });
  }
  if (wanted === 'POST /subscribe' || wanted === 'POST /unsubscribe') {
    const input = await request.json().catch(() => null);
    const status =
      pathname === '/subscribe'
        ? await theOne(env).subscribe(input)
        : await theOne(env).unsubscribe(input?.endpoint);
    return new Response(null, { status });
  }
  return new Response(null, { status: 404 });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    const cors = SITE.test(origin)
      ? {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
          Vary: 'Origin',
        }
      : {};
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }
    const response = await route(request, env);
    const headers = new Headers(response.headers);
    Object.entries(cors).forEach(([name, value]) => headers.set(name, value));
    return new Response(response.body, { status: response.status, headers });
  },

  async scheduled(_event, env) {
    await theOne(env).tick();
  },
};
