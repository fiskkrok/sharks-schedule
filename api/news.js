import { PLAYER_ID } from '../src/config';
import { TEAM_NAMES } from '../src/lib/teams';

const NHL_CONTENT = 'https://forge-dapi.d3.nhle.com/v2/content';
const BLUESKY = 'https://api.bsky.app/xrpc/app.bsky.feed.searchPosts';
const NAME = 'Liljegren';

const HOUR = 60 * 60 * 1000;
const SAME_STORY = 36 * HOUR;
const POSTS_FROM = 21 * 24 * HOUR;
const LOCALES = { en: 'en-us', sv: 'sv-se' };

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

// The NHL tags its articles and clips with the players in them.
const tagged = async (kind, language, limit) => {
  const query = new URLSearchParams({
    'tags.slug': `playerid-${PLAYER_ID}`,
    $limit: limit,
  });
  const { items } = await getJson(
    `${NHL_CONTENT}/${LOCALES[language]}/${kind}?${query}`
  );
  return items;
};

const site = (language) =>
  `https://www.nhl.com/${language === 'sv' ? 'sv/' : ''}`;

const stories = async (language) =>
  (await tagged('stories', language, 12)).map((item) => ({
    title: item.headline || item.title,
    url: `${site(language)}news/${item.slug}`,
    date: item.contentDate,
    language,
  }));

/** "00:01:08" as 1:08 */
const shortTime = (duration) =>
  duration?.replace(/^00:/, '').replace(/^0(?=\d)/, '') ?? null;

const clips = async (language) => {
  // The same goal is often there twice, cut from different broadcasts.
  const goals = new Set();
  const isRepeat = ({ fields }) => {
    const goal = fields?.statsEventId;
    if (goal && goals.has(goal)) return true;
    goals.add(goal);
    return false;
  };
  return (await tagged('videos', 'en', 12))
    .filter((item) => !isRepeat(item))
    .slice(0, 8)
    .map((item) => ({
      title: item.fields?.headline || item.headline || item.title,
      url: `${site(language)}video/${item.slug}`,
      date: item.contentDate,
      duration: shortTime(item.fields?.duration),
    }));
};

const newestFirst = (a, b) => b.date.localeCompare(a.date);

/** Their own language first: the same news in the other one is left out. */
export function mergeStories(own, other) {
  const time = (story) => new Date(story.date).getTime();
  const extra = other.filter(
    (story) =>
      !own.some((mine) => Math.abs(time(mine) - time(story)) < SAME_STORY)
  );
  return [...own, ...extra].sort(newestFirst).slice(0, 12);
}

const HOCKEY = new RegExp(
  `\\b(${[
    ...TEAM_NAMES.map((name) => name.split(' ').at(-1)),
    'NHL',
    'Caps',
    'hockey',
  ].join('|')})\\b`,
  'i'
);
const RUDE = /\b(f+u+c+k\w*|shit\w*|bitch\w*|assh\w+|c+u+n+t\w*)\b/i;

/**
 * Posts worth showing to anyone: about this Liljegren, liked by a few people
 * or from a verified account, and not hidden from logged-out readers.
 */
export function pickPosts(posts, now = Date.now()) {
  return posts
    .filter(({ author, record, labels = [], likeCount = 0 }) => {
      const { text = '', reply, createdAt } = record;
      // Answers to others make no sense alone, but a reporter's own thread does.
      const answer = reply && !reply.parent.uri.includes(author.did);
      const verified = author.verification?.verifiedStatus === 'valid';
      const hidden = [...labels, ...(author.labels ?? [])].some(
        ({ val }) => val !== 'bot'
      );
      return (
        !hidden &&
        !answer &&
        text.includes(NAME) &&
        !RUDE.test(text) &&
        now - new Date(createdAt) < POSTS_FROM &&
        (verified || (likeCount >= 3 && HOCKEY.test(text)))
      );
    })
    .map(({ uri, author, record }) => ({
      text: record.text.replace(/\n\s*\n/g, '\n'),
      author: author.displayName || author.handle,
      url: `https://bsky.app/profile/${author.handle}/post/${uri.split('/').at(-1)}`,
      date: record.createdAt,
    }))
    .sort(newestFirst)
    .slice(0, 8);
}

const posts = async () => {
  const query = new URLSearchParams({ q: NAME, sort: 'latest', limit: 100 });
  return pickPosts((await getJson(`${BLUESKY}?${query}`)).posts);
};

/** Articles, clips and posts about him. One source failing hides only itself. */
export async function news(query) {
  const own = query.get('lang') === 'sv' ? 'sv' : 'en';
  const other = own === 'sv' ? 'en' : 'sv';
  const results = await Promise.allSettled([
    stories(own),
    stories(other),
    clips(own),
    posts(),
  ]);
  if (results.every((result) => result.status === 'rejected')) {
    return { status: 502, jsonBody: { error: 'No source is answering' } };
  }
  const [mine, others, videos, social] = results.map(
    (result) => result.value ?? []
  );
  return {
    jsonBody: {
      stories: mergeStories(mine, others),
      clips: videos.sort(newestFirst),
      posts: social,
    },
    headers: { 'Cache-Control': 'public, max-age=600' },
  };
}
